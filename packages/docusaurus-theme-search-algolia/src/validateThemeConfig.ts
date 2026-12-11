/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {Joi} from '@docusaurus/utils-validation';
import type {DocSearchIndex} from '@docsearch/react';
import type {ThemeConfigValidationContext} from '@docusaurus/types';
import type {
  ThemeConfig,
  ThemeConfigAlgolia,
} from '@docusaurus/theme-search-algolia';

export const DEFAULT_CONFIG = {
  // Enabled by default, as it makes sense in most cases
  // see also https://github.com/meta/docusaurus/issues/5880
  contextualSearch: true,
  searchParameters: {},
  searchPagePath: 'search',
} satisfies Partial<ThemeConfigAlgolia>;

const FacetFiltersSchema = Joi.array().items(
  Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())),
);

const SearchParametersSchema = Joi.object({
  facetFilters: FacetFiltersSchema.optional(),
}).unknown();

const Schema = Joi.object<ThemeConfig>({
  algolia: Joi.object<ThemeConfigAlgolia>({
    // Docusaurus attributes
    contextualSearch: Joi.boolean().default(DEFAULT_CONFIG.contextualSearch),
    externalUrlRegex: Joi.string().optional(),
    // Algolia attributes
    appId: Joi.string().required().messages({
      'any.required':
        '"algolia.appId" is required. If you haven\'t migrated to the new DocSearch infra, please refer to the blog post for instructions: https://docusaurus.io/blog/2021/11/21/algolia-docsearch-migration',
    }),
    apiKey: Joi.string().required(),
    // Single-index shorthand of `indices`
    // TODO Docusaurus v5: consider removing it, DocSearch v5 only has `indices`
    indexName: Joi.string(),
    searchParameters: SearchParametersSchema,
    indices: Joi.array()
      .items(
        Joi.alternatives().try(
          Joi.string(),
          Joi.object({
            name: Joi.string().required(),
            searchParameters: SearchParametersSchema,
          }),
        ),
      )
      .min(1)
      // DocSearch v4 can't query the same index twice
      .unique((a, b) => toIndexObject(a).name === toIndexObject(b).name),
    searchPagePath: Joi.alternatives()
      .try(Joi.boolean().invalid(true), Joi.string())
      .allow(null)
      .default(DEFAULT_CONFIG.searchPagePath),
    replaceSearchResultPathname: Joi.object({
      from: Joi.custom((from) => {
        if (typeof from === 'string') {
          return RegExp.escape(from);
        } else if (from instanceof RegExp) {
          return from.source;
        }
        throw new Error(
          `it should be a RegExp or a string, but received ${from}`,
        );
      }).required(),
      to: Joi.string().required(),
    }).optional(),
    // Ask AI configuration (DocSearch v4 only)
    askAi: Joi.alternatives()
      .try(
        // Simple string format (assistantId only)
        Joi.string(),
        // Full configuration object
        Joi.object({
          assistantId: Joi.string().required(),
          // Optional Ask AI configuration
          indexName: Joi.string().optional(),
          apiKey: Joi.string().optional(),
          appId: Joi.string().optional(),
          searchParameters: Joi.object({
            facetFilters: FacetFiltersSchema.optional(),
          }).optional(),
          suggestedQuestions: Joi.boolean().optional(),
        }),
      )
      .custom(
        (
          askAiInput: string | ThemeConfigAlgolia['askAi'] | undefined,
          helpers,
        ) => {
          if (!askAiInput) {
            return askAiInput;
          }
          const algolia: ThemeConfigAlgolia = helpers.state.ancestors[0];
          const firstIndex = getFirstIndex(algolia);
          const algoliaFacetFilters = firstIndex.searchParameters?.facetFilters;
          if (typeof askAiInput === 'string') {
            return {
              assistantId: askAiInput,
              indexName: firstIndex.name,
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              ...(algoliaFacetFilters
                ? {
                    searchParameters: {
                      facetFilters: algoliaFacetFilters,
                    },
                  }
                : {}),
            } satisfies ThemeConfigAlgolia['askAi'];
          }

          // Fill in missing fields with the top-level Algolia config
          askAiInput.indexName = askAiInput.indexName ?? firstIndex.name;
          askAiInput.apiKey = askAiInput.apiKey ?? algolia.apiKey;
          askAiInput.appId = askAiInput.appId ?? algolia.appId;
          if (
            askAiInput.searchParameters?.facetFilters === undefined &&
            algoliaFacetFilters
          ) {
            askAiInput.searchParameters = askAiInput.searchParameters ?? {};
            askAiInput.searchParameters.facetFilters = algoliaFacetFilters;
          }

          return askAiInput;
        },
      )
      .optional()
      .messages({
        'alternatives.types':
          'askAi must be either a string (assistantId) or an object with indexName, apiKey, appId, and assistantId',
      }),
  })
    .xor('indexName', 'indices')
    .oxor('searchParameters', 'indices')
    .custom(normalizeFirstIndexAttributes)
    .label('themeConfig.algolia')
    .required()
    .unknown(),
});

export function validateThemeConfig({
  validate,
  themeConfig: themeConfigInput,
}: ThemeConfigValidationContext<ThemeConfig>): ThemeConfig {
  const themeConfig = validate(Schema, themeConfigInput);

  return themeConfig;
}

// `indexName` and `searchParameters` always describe the first index,
// for the code reading them, like swizzled components
function normalizeFirstIndexAttributes(
  algolia: ThemeConfigAlgolia,
): ThemeConfigAlgolia {
  const {name, searchParameters = DEFAULT_CONFIG.searchParameters} =
    getFirstIndex(algolia);
  return {...algolia, indexName: name, searchParameters};
}

// The search page and Ask AI only use the first index
function getFirstIndex({
  indexName,
  searchParameters,
  indices,
}: ThemeConfigAlgolia): DocSearchIndex {
  if (!indices) {
    return {name: indexName, searchParameters};
  }
  return toIndexObject(indices[0]!);
}

function toIndexObject(index: DocSearchIndex | string): DocSearchIndex {
  return typeof index === 'string' ? {name: index} : index;
}
