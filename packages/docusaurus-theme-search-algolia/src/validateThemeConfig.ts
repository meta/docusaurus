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
  searchPagePath: 'search',
} satisfies Partial<ThemeConfigAlgolia>;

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

// Ask AI uses the first index by default
// TODO remove with the DocSearch v5 upgrade: its Ask AI has no indexName
//  See https://github.com/meta/docusaurus/pull/13279
function getFirstIndex(indices: ThemeConfigAlgolia['indices']): DocSearchIndex {
  const firstIndex = indices[0]!;
  return typeof firstIndex === 'string' ? {name: firstIndex} : firstIndex;
}

function getIndexName(index: ThemeConfigAlgolia['indices'][number]): string {
  return typeof index === 'string' ? index : index.name;
}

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
    ...RemovedOptionsSchema,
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
          const firstIndex = getFirstIndex(algolia.indices);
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
