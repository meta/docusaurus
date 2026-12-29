/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {Joi} from '@docusaurus/utils-validation';
import type {ThemeConfigValidationContext} from '@docusaurus/types';
import type {
  AskAiConfig,
  ThemeConfig,
  ThemeConfigAlgolia,
  UserThemeConfig,
} from '@docusaurus/theme-search-algolia';

export const DEFAULT_CONFIG = {
  // Enabled by default, as it makes sense in most cases
  // see also https://github.com/meta/docusaurus/issues/5880
  contextualSearch: true,
  searchPagePath: 'search',
} satisfies Partial<ThemeConfigAlgolia>;

// Type checking fails when an option has no schema, or one of the wrong type:
// DocSearch upgrades can't add or change an option without us noticing
function exhaustiveObject<Options>(
  // Joi accepts a string schema for any optional property without Required
  schema: Joi.StrictSchemaMap<Required<NonNullable<Options>>>,
) {
  return (
    Joi.object<Required<NonNullable<Options>>, true>(schema)
      // Sites can upgrade DocSearch and use its new options before we support them
      // See https://github.com/meta/docusaurus/pull/13389
      .unknown()
  );
}

const FacetFiltersSchema = Joi.alternatives().try(
  Joi.string(),
  Joi.array().items(
    Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())),
  ),
);

const SearchParametersSchema = Joi.object({
  facetFilters: FacetFiltersSchema.optional(),
}).unknown(true);

// TODO Docusaurus v5: remove these migration errors
const RemovedOptionsSchema = {
  indexName: Joi.forbidden().messages({
    'any.unknown':
      '"algolia.indexName" is not supported anymore. Use "algolia.indices" instead, for example: indices: [\'YOUR_INDEX_NAME\']',
  }),
  searchParameters: Joi.forbidden().messages({
    'any.unknown':
      '"algolia.searchParameters" is not supported anymore. Move it to the "searchParameters" of an index of "algolia.indices".',
  }),
};

// TODO Docusaurus v5: remove these migration errors
const RemovedAskAiOptionsSchema = {
  assistantId: Joi.forbidden().messages({
    'any.unknown':
      '"algolia.askAi.assistantId" is not supported anymore. Use "algolia.askAi.agentId" instead, with the ID of an Algolia Agent Studio agent: https://docsearch.algolia.com/docs/agent-studio/migrate-to-agent-studio',
  }),
  indexName: Joi.forbidden().messages({
    'any.unknown':
      '"algolia.askAi.indexName" is not supported anymore. The Algolia Agent Studio agent defines the index it searches.',
  }),
};

const UnsupportedAskAiOptionsSchema = {
  tools: Joi.forbidden().messages({
    'any.unknown':
      '"algolia.askAi.tools" is not supported in the theme config, which can\'t contain functions. Swizzle the "SearchBar" component and pass the tools to its "askAi" prop instead: https://docusaurus.io/docs/search#editing-the-algolia-search-component',
  }),
};

const AskAiSearchParametersSchema = SearchParametersSchema.keys({
  // Agent Studio only accepts these, unlike the DocSearch types
  distinct: Joi.alternatives()
    .try(Joi.boolean(), Joi.number().integer())
    .optional(),
})
  // TODO Docusaurus v5: remove this migration error
  .messages({
    'object.base':
      '"algolia.askAi.searchParameters" must be keyed by index name: move its search parameters under the name of the index the agent searches.',
  });

// Agent Studio only accepts UUIDs, unlike the former Ask AI assistant IDs
// TODO Docusaurus v5: remove this migration error
const AgentIdSchema = Joi.string().uuid().messages({
  'string.guid':
    '{{#label}} must be the ID of an Algolia Agent Studio agent, which is a UUID. Ask AI assistant IDs are not supported anymore: https://docsearch.algolia.com/docs/agent-studio/migrate-to-agent-studio',
});

function getIndexName(index: ThemeConfigAlgolia['indices'][number]): string {
  return typeof index === 'string' ? index : index.name;
}

function findSearchParametersIndicesNotInIndices({
  indices,
  searchParameters,
}: Pick<AskAiConfig, 'indices' | 'searchParameters'>): string[] {
  if (!indices?.length) {
    return [];
  }
  return Object.keys(searchParameters ?? {}).filter(
    (indexName) => !indices.includes(indexName),
  );
}

// Optional Ask AI configuration
const AskAiSchema = Joi.alternatives()
  .try(
    // Simple string format (agentId only)
    AgentIdSchema,
    // Full configuration object
    exhaustiveObject<AskAiConfig>({
      ...RemovedAskAiOptionsSchema,
      ...UnsupportedAskAiOptionsSchema,
      agentId: AgentIdSchema.required(),
      // Optional Ask AI configuration
      indices: Joi.array().items(Joi.string()).optional(),
      apiKey: Joi.string().optional(),
      appId: Joi.string().optional(),
      searchParameters: Joi.object()
        .pattern(Joi.string(), AskAiSearchParametersSchema)
        .optional(),
      suggestedQuestions: Joi.boolean().optional(),
      memory: exhaustiveObject<AskAiConfig['memory']>({
        enabled: Joi.bool().optional().default(false),
        userToken: Joi.string().optional(),
      }).optional(),
      promptSuggestions: exhaustiveObject<AskAiConfig['promptSuggestions']>({
        indexName: Joi.string().min(1).required(),
        hitsPerPage: Joi.number().positive().optional().default(3),
      }).optional(),
    }).custom((askAiInput: AskAiConfig, helpers) => {
      const indexNames = findSearchParametersIndicesNotInIndices(askAiInput);
      if (indexNames.length) {
        return helpers.message(
          {
            custom:
              '"algolia.askAi.searchParameters" contains the indices {#indexNames}, missing from "algolia.askAi.indices": the agent only searches these indices.',
          },
          {indexNames},
        );
      }
      return askAiInput;
    }),
  )
  .custom(
    (askAiInput: string | ThemeConfigAlgolia['askAi'] | undefined, helpers) => {
      if (!askAiInput) {
        return askAiInput;
      }
      const algolia: ThemeConfigAlgolia = helpers.state.ancestors[0];
      if (typeof askAiInput === 'string') {
        return {
          agentId: askAiInput,
          apiKey: algolia.apiKey,
          appId: algolia.appId,
        } satisfies ThemeConfigAlgolia['askAi'];
      }

      // Fill in missing fields with the top-level Algolia config
      // Not `indices`: the agent defines the indices it searches
      askAiInput.apiKey = askAiInput.apiKey ?? algolia.apiKey;
      askAiInput.appId = askAiInput.appId ?? algolia.appId;

      return askAiInput;
    },
  )
  .optional();

const Schema = Joi.object<ThemeConfig>({
  algolia: exhaustiveObject<UserThemeConfig['algolia']>({
    // Docusaurus attributes
    contextualSearch: Joi.boolean().default(DEFAULT_CONFIG.contextualSearch),
    externalUrlRegex: Joi.string().optional(),
    // Algolia attributes
    appId: Joi.string().required().messages({
      'any.required':
        '"algolia.appId" is required. If you haven\'t migrated to the new DocSearch infra, please refer to the blog post for instructions: https://docusaurus.io/blog/2021/11/21/algolia-docsearch-migration',
    }),
    apiKey: Joi.string().required(),
    ...RemovedOptionsSchema,
    indices: Joi.array()
      .items(
        Joi.alternatives().try(
          Joi.string(),
          exhaustiveObject<
            Exclude<ThemeConfigAlgolia['indices'][number], string>
          >({
            name: Joi.string().required(),
            searchParameters: SearchParametersSchema,
          }),
        ),
      )
      .min(1)
      // DocSearch throws when it searches the same index twice
      .unique((a, b) => getIndexName(a) === getIndexName(b))
      .required()
      .messages({
        'array.unique':
          '"algolia.indices" can only contain each index name once: DocSearch can\'t search the same index twice.',
      }),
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
    facets: Joi.array()
      .items(
        exhaustiveObject<NonNullable<ThemeConfigAlgolia['facets']>[number]>({
          key: Joi.string().required(),
          label: Joi.string().optional(),
        }),
      )
      .optional(),
    resultBadgeKey: Joi.string().optional(),
    placeholder: Joi.string().allow('').optional(),
    initialQuery: Joi.string().allow('').optional(),
    translations: Joi.object().optional(),
    insights: Joi.alternatives().try(Joi.boolean(), Joi.object()).optional(),
    maxResultsPerGroup: Joi.number().integer().positive().optional(),
    disableUserPersonalization: Joi.boolean().optional(),
    recentSearchesLimit: Joi.number().integer().min(0).optional(),
    recentSearchesWithFavoritesLimit: Joi.number().integer().min(0).optional(),
    keyboardShortcuts: exhaustiveObject<
      ThemeConfigAlgolia['keyboardShortcuts']
    >({
      'Ctrl/Cmd+K': Joi.boolean().optional(),
      '/': Joi.boolean().optional(),
    }).optional(),
    askAi: AskAiSchema,
  })
    .label('themeConfig.algolia')
    .required(),
});

export function validateThemeConfig({
  validate,
  themeConfig: themeConfigInput,
}: ThemeConfigValidationContext<ThemeConfig>): ThemeConfig {
  const themeConfig = validate(Schema, themeConfigInput);

  return themeConfig;
}
