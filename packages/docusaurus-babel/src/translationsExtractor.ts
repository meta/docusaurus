/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {Parser} from 'acorn';
import jsx from 'acorn-jsx';
import {tsPlugin} from '@sveltejs/acorn-typescript';
import {visit} from 'estree-util-visit';
import {logger} from '@docusaurus/logger';
import {fs} from '@docusaurus/fs';
import type {TranslationFileContent} from '@docusaurus/types';
import type {
  CallExpression,
  ImportDeclaration,
  JSXAttribute,
  JSXElement,
  Node,
  ObjectExpression,
  Program,
  VariableDeclarator,
} from 'estree-jsx';

export type SourceCodeFileTranslations = {
  sourceCodeFilePath: string;
  translations: TranslationFileContent;
  warnings: string[];
};

export async function extractAllSourceCodeFileTranslations(
  sourceCodeFilePaths: string[],
): Promise<SourceCodeFileTranslations[]> {
  return Promise.all(
    sourceCodeFilePaths.flatMap((sourceFilePath) =>
      extractSourceCodeFileTranslations(sourceFilePath),
    ),
  );
}

export async function extractSourceCodeFileTranslations(
  sourceCodeFilePath: string,
): Promise<SourceCodeFileTranslations> {
  try {
    const code = await fs.readFile(sourceCodeFilePath, 'utf8');

    const ast = parseSourceCode(code, sourceCodeFilePath);

    const translations = extractSourceCodeAstTranslations(
      ast,
      code,
      sourceCodeFilePath,
    );
    return translations;
  } catch (err) {
    throw new Error(
      logger.interpolate`Error while attempting to extract Docusaurus translations from source code file at path=${sourceCodeFilePath}.`,
      {cause: err},
    );
  }
}

const JsParser = Parser.extend(jsx());
const TsParser = Parser.extend(tsPlugin());
const TsxParser = Parser.extend(tsPlugin({jsx: true}));

function parseSourceCode(code: string, sourceCodeFilePath: string): Program {
  const parsers: {[extension: string]: typeof Parser} = {
    '.ts': TsParser,
    '.tsx': TsxParser,
  };
  const parser = parsers[path.extname(sourceCodeFilePath)] ?? JsParser;
  return parser.parse(code, {
    sourceType: 'module',
    ecmaVersion: 'latest',
    locations: true,
    ranges: true,
  }) as Program;
}

function extractSourceCodeAstTranslations(
  ast: Program,
  code: string,
  sourceCodeFilePath: string,
): SourceCodeFileTranslations {
  function sourceWarningPart(node: Node) {
    return `File: ${sourceCodeFilePath} at line ${node.loc?.start.line ?? '?'}
Full code: ${code.slice(...node.range!)}`;
  }

  const translations: TranslationFileContent = {};
  const warnings: string[] = [];

  // If the imports are not found, don't process the rest to avoid false
  // positives
  const {translateComponentName, translateFunctionName} =
    findTranslateImportNames(ast);

  const moduleConstants = findModuleConstants(ast);
  const evaluate = (node: Node | null | undefined) =>
    evaluateStatically(node, moduleConstants);

  function extractTranslateComponent(element: JSXElement) {
    function evaluateJSXProp(propName: string): string | undefined {
      const attribute = element.openingElement.attributes.find(
        (attr): attr is JSXAttribute =>
          attr.type === 'JSXAttribute' && attr.name.name === propName,
      );

      if (attribute) {
        const attributeValue = attribute.value;

        const attributeValueEvaluated =
          attributeValue?.type === 'JSXExpressionContainer'
            ? evaluate(attributeValue.expression)
            : evaluate(attributeValue);

        if (
          attributeValueEvaluated.confident &&
          typeof attributeValueEvaluated.value === 'string'
        ) {
          return attributeValueEvaluated.value;
        }
        warnings.push(
          `<Translate> prop=${propName} should be a statically evaluable object.
Example: <Translate id="optional id" description="optional description">Message</Translate>
Dynamically constructed values are not allowed, because they prevent translations to be extracted.
${sourceWarningPart(element)}`,
        );
      }

      return undefined;
    }

    const id = evaluateJSXProp('id');
    const description = evaluateJSXProp('description');
    let message: string;

    // Handle empty content
    if (!element.children.length) {
      if (!id) {
        warnings.push(`<Translate> without children must have id prop.
Example: <Translate id="my-id" />
${sourceWarningPart(element)}`);
      } else {
        translations[id] = {
          message: id,
          ...(description && {description}),
        };
      }

      return;
    }

    // Handle single non-empty content
    const singleChildren = element.children
      // Remove empty/useless text nodes that might be around our
      // translation! Makes the translation system more reliable to JSX
      // formatting issues
      .filter(
        (children) =>
          !(
            children.type === 'JSXText' &&
            children.value.replace('\n', '').trim() === ''
          ),
      )
      .pop();

    if (singleChildren?.type === 'JSXText') {
      message = singleChildren.value.trim().replace(/\s+/g, ' ');
    } else if (
      singleChildren?.type === 'JSXExpressionContainer' &&
      evaluate(singleChildren.expression).confident
    ) {
      message = String(evaluate(singleChildren.expression).value);
    } else {
      warnings.push(
        `Translate content could not be extracted. It has to be a static string and use optional but static props, like <Translate id="my-id" description="my-description">text</Translate>.
${sourceWarningPart(element)}`,
      );
      return;
    }

    translations[id ?? message] = {
      message,
      ...(description && {description}),
    };
  }

  function extractTranslateCall(call: CallExpression) {
    const args = call.arguments;
    if (args.length === 1 || args.length === 2) {
      // translate("x" + "y"); => translate("xy");
      const firstArgEvaluated = evaluate(args[0]);

      if (
        firstArgEvaluated.confident &&
        typeof firstArgEvaluated.value === 'object'
      ) {
        const {message, id, description} = firstArgEvaluated.value as {
          [propName: string]: unknown;
        };
        translations[String(id ?? message)] = {
          message: String(message ?? id),
          ...(Boolean(description) && {description: String(description)}),
        };
      } else {
        warnings.push(
          `translate() first arg should be a statically evaluable object.
Example: translate({message: "text",id: "optional.id",description: "optional description"}
Dynamically constructed values are not allowed, because they prevent translations to be extracted.
${sourceWarningPart(call)}`,
        );
      }
    } else {
      warnings.push(
        `translate() function only takes 1 or 2 args
${sourceWarningPart(call)}`,
      );
    }
  }

  visit(ast, (node) => {
    if (
      translateComponentName &&
      node.type === 'JSXElement' &&
      node.openingElement.name.type === 'JSXIdentifier' &&
      node.openingElement.name.name === translateComponentName
    ) {
      extractTranslateComponent(node);
    }
    if (
      translateFunctionName &&
      node.type === 'CallExpression' &&
      node.callee.type === 'Identifier' &&
      node.callee.name === translateFunctionName
    ) {
      extractTranslateCall(node);
    }
  });

  return {sourceCodeFilePath, translations, warnings};
}

function findTranslateImportNames(ast: Program): {
  translateComponentName: string | undefined;
  translateFunctionName: string | undefined;
} {
  const translateImport = ast.body
    .filter(
      (node): node is ImportDeclaration =>
        node.type === 'ImportDeclaration' &&
        // TypeScript-only attribute, not part of the ESTree types
        (node as {importKind?: string}).importKind !== 'type' &&
        node.source.value === '@docusaurus/Translate',
    )
    .at(-1);

  const defaultImport = translateImport?.specifiers.find(
    (specifier) => specifier.type === 'ImportDefaultSpecifier',
  );
  const callbackImport = translateImport?.specifiers.find(
    (specifier) =>
      specifier.type === 'ImportSpecifier' &&
      (specifier.imported.type === 'Identifier'
        ? specifier.imported.name
        : specifier.imported.value) === 'translate',
  );

  return {
    translateComponentName: defaultImport?.local.name,
    translateFunctionName: callbackImport?.local.name,
  };
}

type ModuleConstants = Map<string, VariableDeclarator>;

function findModuleConstants(ast: Program): ModuleConstants {
  const declarators = ast.body
    .map((node) =>
      node.type === 'ExportNamedDeclaration' ? node.declaration : node,
    )
    .flatMap((node) =>
      node?.type === 'VariableDeclaration' && node.kind === 'const'
        ? node.declarations
        : [],
    );
  return new Map(
    declarators.flatMap((declarator) =>
      declarator.id.type === 'Identifier'
        ? [[declarator.id.name, declarator]]
        : [],
    ),
  );
}

const Dynamic = Symbol('Dynamic');

type StaticEvaluation = {confident: boolean; value?: unknown};

function evaluateStatically(
  node: Node | null | undefined,
  moduleConstants: ModuleConstants,
): StaticEvaluation {
  const value = evaluateValue(node, moduleConstants);
  return value === Dynamic ? {confident: false} : {confident: true, value};
}

// Only evaluates what translation messages need: literals, concatenations,
// and module constants. Returns Dynamic for everything else.
function evaluateValue(
  node: Node | null | undefined,
  moduleConstants: ModuleConstants,
): unknown {
  const evaluate = (child: Node | null | undefined) =>
    evaluateValue(child, moduleConstants);

  switch (node?.type) {
    case 'Literal':
      // A regexp literal has a RegExp object value
      return typeof node.value === 'object' && node.value !== null
        ? Dynamic
        : node.value;

    case 'TemplateLiteral': {
      const expressions = node.expressions.map(evaluate);
      return expressions.includes(Dynamic)
        ? Dynamic
        : node.quasis
            .map(
              (quasi, i) =>
                quasi.value.cooked +
                (i < expressions.length ? String(expressions[i]) : ''),
            )
            .join('');
    }

    case 'BinaryExpression': {
      const left = evaluate(node.left);
      const right = evaluate(node.right);
      return node.operator !== '+' || left === Dynamic || right === Dynamic
        ? Dynamic
        : (left as string) + (right as string);
    }

    case 'ObjectExpression':
      return evaluateObject(node, moduleConstants);

    case 'Identifier': {
      const declarator = moduleConstants.get(node.name);
      // A constant can't be used before its declaration: this also prevents
      // infinite recursions on constants referencing themselves
      return declarator && node.range![0] > declarator.range![1]
        ? evaluate(declarator.init)
        : Dynamic;
    }

    default:
      return Dynamic;
  }
}

function evaluateObject(
  node: ObjectExpression,
  moduleConstants: ModuleConstants,
): unknown {
  const entries = node.properties.map((property) => {
    if (
      property.type !== 'Property' ||
      property.computed ||
      property.method ||
      property.kind !== 'init'
    ) {
      return Dynamic;
    }
    const key =
      property.key.type === 'Identifier'
        ? property.key.name
        : evaluateValue(property.key, moduleConstants);
    const value = evaluateValue(property.value, moduleConstants);
    return key === Dynamic || value === Dynamic
      ? Dynamic
      : ([key, value] as const);
  });
  return entries.some((entry) => entry === Dynamic)
    ? Dynamic
    : Object.fromEntries(entries as [string, unknown][]);
}
