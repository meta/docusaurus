/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {DEFAULT_CONFIG, validateThemeConfig} from '../validateThemeConfig';
import type {Joi} from '@docusaurus/utils-validation';
import type {
  ThemeConfig,
  UserThemeConfig,
} from '@docusaurus/theme-search-algolia';

type AlgoliaInput = UserThemeConfig['algolia'];

function testValidateThemeConfig(algolia: AlgoliaInput) {
  function validate(
    schema: Joi.ObjectSchema<ThemeConfig>,
    cfg: ThemeConfig,
  ): ThemeConfig {
    const {value, error} = schema.validate(cfg, {
      convert: false,
    });
    if (error) {
      throw error;
    }
    return value;
  }

  return validateThemeConfig({
    themeConfig: (algolia ? {algolia} : {}) as ThemeConfig,
    validate,
  });
}

describe('validateThemeConfig', () => {
  it('minimal config', () => {
    const algolia: AlgoliaInput = {
      indices: ['index'],
      apiKey: 'apiKey',
      appId: 'BH4D9OD16A',
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('unknown attributes', () => {
    const algolia: AlgoliaInput = {
      indices: ['index'],
      apiKey: 'apiKey',
      // @ts-expect-error: expected type error!
      unknownKey: 'unknownKey',
      appId: 'BH4D9OD16A',
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  describe('DocSearch options', () => {
    const requiredOptions = {
      indices: ['index'],
      apiKey: 'apiKey',
      appId: 'BH4D9OD16A',
    };

    it.each<Partial<NonNullable<AlgoliaInput>>>([
      {placeholder: 'Search the docs'},
      {placeholder: ''},
      {initialQuery: 'docusaurus'},
      {initialQuery: ''},
      {translations: {button: {buttonText: 'Search'}}},
      {insights: true},
      {insights: {}},
      {maxResultsPerGroup: 1},
      {disableUserPersonalization: true},
      {recentSearchesLimit: 0},
      {recentSearchesWithFavoritesLimit: 0},
      {keyboardShortcuts: {}},
      {keyboardShortcuts: {'/': false, 'Ctrl/Cmd+K': false}},
    ])('accepts %j', (options) => {
      expect(testValidateThemeConfig({...requiredOptions, ...options})).toEqual(
        {algolia: {...DEFAULT_CONFIG, ...requiredOptions, ...options}},
      );
    });

    it.each([
      [{placeholder: 42}, '"algolia.placeholder" must be a string'],
      [{initialQuery: 42}, '"algolia.initialQuery" must be a string'],
      [{translations: 'fr'}, '"algolia.translations" must be of type object'],
      [
        {insights: 'yes'},
        '"algolia.insights" must be one of [boolean, object]',
      ],
      [
        {maxResultsPerGroup: 'many'},
        '"algolia.maxResultsPerGroup" must be a number',
      ],
      [
        {maxResultsPerGroup: 0},
        '"algolia.maxResultsPerGroup" must be a positive number',
      ],
      [
        {maxResultsPerGroup: 1.5},
        '"algolia.maxResultsPerGroup" must be an integer',
      ],
      [
        {disableUserPersonalization: 'yes'},
        '"algolia.disableUserPersonalization" must be a boolean',
      ],
      [
        {recentSearchesLimit: -1},
        '"algolia.recentSearchesLimit" must be greater than or equal to 0',
      ],
      [
        {recentSearchesLimit: 1.5},
        '"algolia.recentSearchesLimit" must be an integer',
      ],
      [
        {recentSearchesWithFavoritesLimit: -1},
        '"algolia.recentSearchesWithFavoritesLimit" must be greater than or equal to 0',
      ],
      [
        {recentSearchesWithFavoritesLimit: 1.5},
        '"algolia.recentSearchesWithFavoritesLimit" must be an integer',
      ],
      [
        {keyboardShortcuts: true},
        '"algolia.keyboardShortcuts" must be of type object',
      ],
      [
        {keyboardShortcuts: {'/': 'no'}},
        '"algolia.keyboardShortcuts./" must be a boolean',
      ],
      [
        {keyboardShortcuts: {'Ctrl/Cmd+K': 'no'}},
        '"algolia.keyboardShortcuts.Ctrl/Cmd+K" must be a boolean',
      ],
    ])('rejects %j', (options, errorMessage) => {
      const algolia = {...requiredOptions, ...options} as AlgoliaInput;
      expect(() => testValidateThemeConfig(algolia)).toThrow(errorMessage);
    });
  });

  it('accepts unknown options in nested DocSearch objects', () => {
    const algolia: AlgoliaInput = {
      apiKey: 'apiKey',
      appId: 'BH4D9OD16A',
      // @ts-expect-error: expected type error!
      indices: [{name: 'index', unknownKey: 'value'}],
      // @ts-expect-error: expected type error!
      facets: [{key: 'version', unknownKey: 'value'}],
      // @ts-expect-error: expected type error!
      keyboardShortcuts: {'/': false, unknownKey: true},
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('undefined config', () => {
    const algolia = undefined;
    expect(() =>
      testValidateThemeConfig(algolia),
    ).toThrowErrorMatchingInlineSnapshot(
      `[ValidationError: "themeConfig.algolia" is required]`,
    );
  });

  it('empty config', () => {
    expect(() =>
      testValidateThemeConfig(
        // @ts-expect-error: expected type error!
        {},
      ),
    ).toThrowErrorMatchingInlineSnapshot(
      `[ValidationError: "algolia.appId" is required. If you haven't migrated to the new DocSearch infra, please refer to the blog post for instructions: https://docusaurus.io/blog/2021/11/21/algolia-docsearch-migration]`,
    );
  });

  it('missing indices config', () => {
    // @ts-expect-error: expected type error!
    const algolia: AlgoliaInput = {
      apiKey: 'apiKey',
      appId: 'BH4D9OD16A',
    };
    expect(() =>
      testValidateThemeConfig(algolia),
    ).toThrowErrorMatchingInlineSnapshot(
      `[ValidationError: "algolia.indices" is required]`,
    );
  });

  it('missing apiKey config', () => {
    // @ts-expect-error: expected type error!
    const algolia: AlgoliaInput = {
      indices: ['indexName'],
      appId: 'BH4D9OD16A',
    };
    expect(() =>
      testValidateThemeConfig(algolia),
    ).toThrowErrorMatchingInlineSnapshot(
      `[ValidationError: "algolia.apiKey" is required]`,
    );
  });

  it('missing appId config', () => {
    // @ts-expect-error: expected type error!
    const algolia: AlgoliaInput = {
      indices: ['indexName'],
      apiKey: 'apiKey',
    };
    expect(() =>
      testValidateThemeConfig(algolia),
    ).toThrowErrorMatchingInlineSnapshot(
      `[ValidationError: "algolia.appId" is required. If you haven't migrated to the new DocSearch infra, please refer to the blog post for instructions: https://docusaurus.io/blog/2021/11/21/algolia-docsearch-migration]`,
    );
  });

  describe('removed options', () => {
    it('rejects indexName', () => {
      const algolia = {
        appId: 'BH4D9OD16A',
        apiKey: 'apiKey',
        indexName: 'index',
      } as unknown as AlgoliaInput;
      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.indexName" is not supported anymore. Use "algolia.indices" instead, for example: indices: ['YOUR_INDEX_NAME']]`,
      );
    });

    it('rejects top-level searchParameters', () => {
      const algolia = {
        appId: 'BH4D9OD16A',
        apiKey: 'apiKey',
        indices: ['index'],
        searchParameters: {facetFilters: ['language:en']},
      } as unknown as AlgoliaInput;
      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.searchParameters" is not supported anymore. Move it to the "searchParameters" of an index of "algolia.indices".]`,
      );
    });
  });

  describe('indices config', () => {
    it('accepts string and object indices', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        apiKey: 'apiKey',
        indices: [
          'primary-index',
          {
            name: 'secondary-index',
            searchParameters: {
              facetFilters: [
                'language:en',
                ['version:current', 'version:next'],
              ],
              hitsPerPage: 5,
            },
          },
        ],
      };

      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
        },
      });
    });

    it('rejects an empty indices array', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        apiKey: 'apiKey',
        indices: [],
      };

      expect(() => testValidateThemeConfig(algolia)).toThrow(
        '"algolia.indices" must contain at least 1 items',
      );
    });

    it('rejects the same index name twice', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        apiKey: 'apiKey',
        indices: [
          'index',
          {name: 'index', searchParameters: {facetFilters: ['language:en']}},
        ],
      };

      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.indices" can only contain each index name once: DocSearch can't search the same index twice.]`,
      );
    });

    it('rejects an index object without a name', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        apiKey: 'apiKey',
        indices: [
          // @ts-expect-error: expected type error: missing name
          {searchParameters: {facetFilters: ['language:en']}},
        ],
      };

      expect(() => testValidateThemeConfig(algolia)).toThrow(
        '"algolia.indices[0].name" is required',
      );
    });
  });

  it('contextualSearch config', () => {
    const algolia: AlgoliaInput = {
      appId: 'BH4D9OD16A',
      indices: ['index'],
      apiKey: 'apiKey',
      contextualSearch: true,
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('translations config with Ask AI translations', () => {
    const algolia: AlgoliaInput = {
      appId: 'BH4D9OD16A',
      indices: ['index'],
      apiKey: 'apiKey',
      translations: {
        button: {buttonText: 'Search'},
        modal: {searchBox: {placeholderTextAskAi: 'Ask a question'}},
      },
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('externalUrlRegex config', () => {
    const algolia: AlgoliaInput = {
      appId: 'BH4D9OD16A',
      indices: ['index'],
      apiKey: 'apiKey',
      externalUrlRegex: 'http://external-domain.com',
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  describe('searchPagePath config', () => {
    it.each([false, null, 'custom-search'] as const)(
      'accepts %j',
      (searchPagePath) => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          searchPagePath,
        };

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
          },
        });
      },
    );

    it('rejects true', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        // @ts-expect-error: expected type error
        searchPagePath: true,
      };

      expect(() => testValidateThemeConfig(algolia)).toThrow(
        '"algolia.searchPagePath" contains an invalid value',
      );
    });
  });

  describe('replaceSearchResultPathname', () => {
    it('escapes from string', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        replaceSearchResultPathname: {
          from: '/docs/some-\\special-.[regexp]{chars*}',
          to: '/abc',
        },
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
          replaceSearchResultPathname: {
            from: '\\/docs\\/some\\x2d\\\\special\\x2d\\.\\[regexp\\]\\{chars\\*\\}',
            to: '/abc',
          },
        },
      });
    });

    it('converts from regexp to string', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        replaceSearchResultPathname: {
          from: /^\/docs\/(?:1\.0|next)/,
          to: '/abc',
        },
      };

      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
          replaceSearchResultPathname: {
            from: '^\\/docs\\/(?:1\\.0|next)',
            to: '/abc',
          },
        },
      });
    });

    it('rejects an invalid from value', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        replaceSearchResultPathname: {
          // @ts-expect-error: expected type error
          from: 42,
          to: '/abc',
        },
      };

      expect(() => testValidateThemeConfig(algolia)).toThrow(
        /it should be a RegExp or a string, but received 42/,
      );
    });

    it('rejects unknown properties', () => {
      const algolia: AlgoliaInput = {
        indices: ['index'],
        apiKey: 'apiKey',
        appId: 'BH4D9OD16A',
        // @ts-expect-error: expected type error!
        replaceSearchResultPathname: {from: '/docs/', to: '/', unknown: true},
      };
      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.replaceSearchResultPathname.unknown" is not allowed]`,
      );
    });

    it('rejects a missing to value', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        // @ts-expect-error: expected type error
        replaceSearchResultPathname: {from: '/docs'},
      };

      expect(() => testValidateThemeConfig(algolia)).toThrow(
        '"algolia.replaceSearchResultPathname.to" is required',
      );
    });
  });

  it('searchParameters.facetFilters search config', () => {
    const algolia: AlgoliaInput = {
      appId: 'BH4D9OD16A',
      indices: [
        {name: 'index', searchParameters: {facetFilters: ['version:1.0']}},
      ],
      apiKey: 'apiKey',
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('searchParameters.facetFilters string search config', () => {
    const algolia: AlgoliaInput = {
      appId: 'BH4D9OD16A',
      indices: [
        {name: 'index', searchParameters: {facetFilters: 'version:1.0'}},
      ],
      apiKey: 'apiKey',
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('askAi.searchParameters.facetFilters string config', () => {
    const algolia: AlgoliaInput = {
      appId: 'BH4D9OD16A',
      indices: ['index'],
      apiKey: 'apiKey',
      askAi: {
        agentId: '11111111-2222-4333-8444-555555555555',
        apiKey: 'apiKey',
        appId: 'BH4D9OD16A',
        searchParameters: {index: {facetFilters: 'version:1.0'}},
      },
    };
    expect(testValidateThemeConfig(algolia)).toEqual({
      algolia: {
        ...DEFAULT_CONFIG,
        ...algolia,
      },
    });
  });

  it('rejects invalid facetFilters', () => {
    expect(() =>
      testValidateThemeConfig({
        appId: 'BH4D9OD16A',
        indices: [
          {
            name: 'index',
            searchParameters: {facetFilters: 42 as unknown as string},
          },
        ],
        apiKey: 'apiKey',
      }),
    ).toThrow();
  });

  describe('facets config', () => {
    it('accepts facets and a result badge key', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        facets: [{key: 'language', label: 'Language'}, {key: 'version'}],
        resultBadgeKey: 'language',
      };

      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
        },
      });
    });

    it('rejects a facet without a key', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        // @ts-expect-error: expected type error: missing key
        facets: [{label: 'Language'}],
      };

      expect(() => testValidateThemeConfig(algolia)).toThrow(
        '"algolia.facets[0].key" is required',
      );
    });
  });

  describe('askAi config validation', () => {
    it('accepts string format (agentId)', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        askAi: '11111111-2222-4333-8444-555555555555',
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            apiKey: algolia.apiKey,
            appId: algolia.appId,
          },
        },
      });
    });

    it('accepts minimal object format', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        askAi: {
          agentId: '11111111-2222-4333-8444-555555555555',
        },
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            apiKey: algolia.apiKey,
            appId: algolia.appId,
          },
        },
      });
    });

    it('accepts full object format', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        askAi: {
          apiKey: 'ai-apiKey',
          appId: 'ai-appId',
          agentId: '11111111-2222-4333-8444-555555555555',
        },
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
        },
      });
    });

    it('rejects invalid type', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        // @ts-expect-error: expected type error
        askAi: 123, // Invalid: should be string or object
      };
      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.askAi" must be one of [string, object]]`,
      );
    });

    it('rejects empty askAi', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        // @ts-expect-error: expected type error: missing mandatory fields
        askAi: {},
      };
      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.askAi.agentId" is required]`,
      );
    });

    it('accepts undefined askAi', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
        },
      });
    });

    it('accepts unknown options', () => {
      const algolia: AlgoliaInput = {
        indices: ['index'],
        apiKey: 'apiKey',
        appId: 'BH4D9OD16A',
        askAi: {
          agentId: '11111111-2222-4333-8444-555555555555',
          apiKey: 'apiKey',
          appId: 'BH4D9OD16A',
          // @ts-expect-error: expected type error!
          unknownKey: 'value',
        },
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
        },
      });
    });

    it('accepts unknown options in nested objects', () => {
      const algolia: AlgoliaInput = {
        indices: ['index'],
        apiKey: 'apiKey',
        appId: 'BH4D9OD16A',
        askAi: {
          agentId: '11111111-2222-4333-8444-555555555555',
          apiKey: 'apiKey',
          appId: 'BH4D9OD16A',
          // @ts-expect-error: expected type error!
          memory: {enabled: true, unknownKey: 'value'},
          promptSuggestions: {
            indexName: 'suggestions',
            hitsPerPage: 3,
            // @ts-expect-error: expected type error!
            unknownKey: 'value',
          },
        },
      };
      expect(testValidateThemeConfig(algolia)).toEqual({
        algolia: {
          ...DEFAULT_CONFIG,
          ...algolia,
        },
      });
    });

    it('rejects tools', () => {
      const algolia: AlgoliaInput = {
        appId: 'BH4D9OD16A',
        indices: ['index'],
        apiKey: 'apiKey',
        // @ts-expect-error: expected type error
        askAi: {agentId: '11111111-2222-4333-8444-555555555555', tools: {}},
      };
      expect(() =>
        testValidateThemeConfig(algolia),
      ).toThrowErrorMatchingInlineSnapshot(
        `[ValidationError: "algolia.askAi.tools" is not supported in the theme config, which can't contain functions. Swizzle the "SearchBar" component and pass the tools to its "askAi" prop instead: https://docusaurus.io/docs/search#editing-the-algolia-search-component]`,
      );
    });

    describe('removed options', () => {
      function testRemovedAskAiOptions(
        askAi: string | {[key: string]: unknown},
      ) {
        return testValidateThemeConfig({
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          // @ts-expect-error: removed options
          askAi,
        });
      }

      it('rejects assistantId', () => {
        expect(() =>
          testRemovedAskAiOptions({assistantId: 'my-assistant-id'}),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.assistantId" is not supported anymore. Use "algolia.askAi.agentId" instead, with the ID of an Algolia Agent Studio agent: https://docsearch.algolia.com/docs/agent-studio/migrate-to-agent-studio]`,
        );
      });

      it('rejects a former assistant ID as string format', () => {
        expect(() =>
          testRemovedAskAiOptions('my-assistant-id'),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi" must be the ID of an Algolia Agent Studio agent, which is a UUID. Ask AI assistant IDs are not supported anymore: https://docsearch.algolia.com/docs/agent-studio/migrate-to-agent-studio]`,
        );
      });

      it('rejects a former assistant ID as agentId', () => {
        expect(() =>
          testRemovedAskAiOptions({agentId: 'my-assistant-id'}),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.agentId" must be the ID of an Algolia Agent Studio agent, which is a UUID. Ask AI assistant IDs are not supported anymore: https://docsearch.algolia.com/docs/agent-studio/migrate-to-agent-studio]`,
        );
      });

      it('rejects indexName', () => {
        expect(() =>
          testRemovedAskAiOptions({
            agentId: '11111111-2222-4333-8444-555555555555',
            indexName: 'index',
          }),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.indexName" is not supported anymore. The Algolia Agent Studio agent defines the index it searches.]`,
        );
      });

      it('rejects searchParameters not keyed by index name', () => {
        expect(() =>
          testRemovedAskAiOptions({
            agentId: '11111111-2222-4333-8444-555555555555',
            searchParameters: {facetFilters: ['type:content']},
          }),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.searchParameters" must be keyed by index name: move its search parameters under the name of the index the agent searches.]`,
        );
      });
    });

    describe('Ask AI search parameters', () => {
      it('accepts Ask AI facet filters', () => {
        const algolia = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            indices: ['ai-index'],
            apiKey: 'ai-apiKey',
            appId: 'ai-appId',
            agentId: '11111111-2222-4333-8444-555555555555',
            searchParameters: {
              'ai-index': {
                facetFilters: ['version:1.0'],
              },
            },
          },
        } satisfies AlgoliaInput;

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
          },
        });
      });

      it('does not inherit Algolia facet filters', () => {
        const algolia = {
          appId: 'BH4D9OD16A',
          indices: [
            {
              name: 'index',
              searchParameters: {
                facetFilters: ['version:1.0'],
              },
            },
          ],
          apiKey: 'apiKey',
          askAi: {
            indices: ['ai-index'],
            apiKey: 'ai-apiKey',
            appId: 'ai-appId',
            agentId: '11111111-2222-4333-8444-555555555555',
            searchParameters: {},
          },
        } satisfies AlgoliaInput;

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
          },
        });
      });

      it('does not inherit Algolia facet filters with string format', () => {
        const algolia = {
          appId: 'BH4D9OD16A',
          indices: [
            {
              name: 'index',
              searchParameters: {
                facetFilters: ['version:1.0'],
              },
            },
          ],
          apiKey: 'apiKey',
          askAi: '11111111-2222-4333-8444-555555555555',
        } satisfies AlgoliaInput;

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
            askAi: {
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              agentId: '11111111-2222-4333-8444-555555555555',
            },
          },
        });
      });

      it.each([true, 2] as const)(
        'accepts all search parameters with distinct %j',
        (distinct) => {
          const algolia = {
            appId: 'BH4D9OD16A',
            indices: ['index'],
            apiKey: 'apiKey',
            askAi: {
              agentId: '11111111-2222-4333-8444-555555555555',
              searchParameters: {
                'ai-index': {
                  facetFilters: ['language:en', 'version:current'],
                  filters: 'type:docs',
                  attributesToRetrieve: ['content', 'url'],
                  restrictSearchableAttributes: ['content'],
                  distinct,
                },
              },
            },
          } satisfies AlgoliaInput;

          expect(testValidateThemeConfig(algolia)).toEqual({
            algolia: {
              ...DEFAULT_CONFIG,
              ...algolia,
              askAi: {
                ...algolia.askAi,
                apiKey: algolia.apiKey,
                appId: algolia.appId,
              },
            },
          });
        },
      );

      it.each([
        [
          'url',
          '"algolia.askAi.searchParameters.ai-index.distinct" must be one of [boolean, number]',
        ],
        [
          1.5,
          '"algolia.askAi.searchParameters.ai-index.distinct" must be an integer',
        ],
      ] as const)('rejects distinct %j', (distinct, error) => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            searchParameters: {'ai-index': {distinct}},
          },
        };

        expect(() => testValidateThemeConfig(algolia)).toThrowError(error);
      });

      it('rejects all the searchParameters indices missing from indices', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            indices: ['ai-index'],
            searchParameters: {
              'ai-index-typo': {},
              'ai-index': {},
              'other-index': {},
            },
          },
        };

        expect(() =>
          testValidateThemeConfig(algolia),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.searchParameters" contains the indices [ai-index-typo, other-index], missing from "algolia.askAi.indices": the agent only searches these indices.]`,
        );
      });

      it.each([undefined, []])(
        'accepts any searchParameters index with indices %j',
        (indices) => {
          const algolia: AlgoliaInput = {
            appId: 'BH4D9OD16A',
            indices: ['index'],
            apiKey: 'apiKey',
            askAi: {
              agentId: '11111111-2222-4333-8444-555555555555',
              indices,
              searchParameters: {'ai-index': {}},
            },
          };

          expect(testValidateThemeConfig(algolia).algolia.askAi).toEqual({
            agentId: '11111111-2222-4333-8444-555555555555',
            indices,
            searchParameters: {'ai-index': {}},
            apiKey: 'apiKey',
            appId: 'BH4D9OD16A',
          });
        },
      );

      it('rejects invalid facet filters', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            searchParameters: {
              'ai-index': {
                // @ts-expect-error: expected type error
                facetFilters: [42],
              },
            },
          },
        };

        expect(() =>
          testValidateThemeConfig(algolia),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.searchParameters.ai-index.facetFilters[0]" must be one of [string, array]]`,
        );
      });
    });

    describe('Ask AI memory', () => {
      it('defaults enabled to false', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            memory: {userToken: 'user-token'},
          },
        };

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
            askAi: {
              agentId: '11111111-2222-4333-8444-555555555555',
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              memory: {
                enabled: false,
                userToken: 'user-token',
              },
            },
          },
        });
      });

      it('rejects an invalid enabled value', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            memory: {
              // @ts-expect-error: expected type error
              enabled: 'yes',
            },
          },
        };

        expect(() => testValidateThemeConfig(algolia)).toThrowError(
          '"algolia.askAi.memory.enabled" must be a boolean',
        );
      });
    });

    describe('Ask AI prompt suggestions', () => {
      it('defaults hitsPerPage to 3', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            promptSuggestions: {indexName: 'prompt-suggestions'},
          },
        };

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
            askAi: {
              agentId: '11111111-2222-4333-8444-555555555555',
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              promptSuggestions: {
                indexName: 'prompt-suggestions',
                hitsPerPage: 3,
              },
            },
          },
        });
      });

      it('preserves an explicit hitsPerPage', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            promptSuggestions: {
              indexName: 'prompt-suggestions',
              hitsPerPage: 5,
            },
          },
        };

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
            askAi: {
              agentId: '11111111-2222-4333-8444-555555555555',
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              promptSuggestions: {
                indexName: 'prompt-suggestions',
                hitsPerPage: 5,
              },
            },
          },
        });
      });

      it('rejects an empty indexName', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            promptSuggestions: {indexName: ''},
          },
        };

        expect(() => testValidateThemeConfig(algolia)).toThrowError(
          '"algolia.askAi.promptSuggestions.indexName" is not allowed to be empty',
        );
      });

      it('rejects a non-positive hitsPerPage', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            promptSuggestions: {
              indexName: 'prompt-suggestions',
              hitsPerPage: 0,
            },
          },
        };

        expect(() => testValidateThemeConfig(algolia)).toThrowError(
          '"algolia.askAi.promptSuggestions.hitsPerPage" must be a positive number',
        );
      });
    });

    describe('Ask AI suggestedQuestions', () => {
      it('accepts suggestedQuestions as true', () => {
        const algolia = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            suggestedQuestions: true,
          },
        } satisfies AlgoliaInput;

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
            askAi: {
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              agentId: '11111111-2222-4333-8444-555555555555',
              suggestedQuestions: true,
            },
          },
        });
      });

      it('accepts suggestedQuestions as false', () => {
        const algolia = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            suggestedQuestions: false,
          },
        } satisfies AlgoliaInput;

        expect(testValidateThemeConfig(algolia)).toEqual({
          algolia: {
            ...DEFAULT_CONFIG,
            ...algolia,
            askAi: {
              apiKey: algolia.apiKey,
              appId: algolia.appId,
              agentId: '11111111-2222-4333-8444-555555555555',
              suggestedQuestions: false,
            },
          },
        });
      });

      it('rejects invalid suggestedQuestions type', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            // @ts-expect-error: expected type error
            suggestedQuestions: 'invalid-string',
          },
        };
        expect(() =>
          testValidateThemeConfig(algolia),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.suggestedQuestions" must be a boolean]`,
        );
      });

      it('rejects suggestedQuestions as number', () => {
        const algolia: AlgoliaInput = {
          appId: 'BH4D9OD16A',
          indices: ['index'],
          apiKey: 'apiKey',
          askAi: {
            agentId: '11111111-2222-4333-8444-555555555555',
            // @ts-expect-error: expected type error
            suggestedQuestions: 123,
          },
        };
        expect(() =>
          testValidateThemeConfig(algolia),
        ).toThrowErrorMatchingInlineSnapshot(
          `[ValidationError: "algolia.askAi.suggestedQuestions" must be a boolean]`,
        );
      });
    });
  });
});
