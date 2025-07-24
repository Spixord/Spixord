/**
 * @generated SignedSource<<d2029d75a665ea94fee77c8aafa069f6>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AnalyticsQuery$variables = {
  assetId: string;
};
export type AnalyticsQuery$data = {
  readonly assetAnalytics: {
    readonly dailyMetrics: ReadonlyArray<{
      readonly assetId: string;
      readonly conversionRate: number | null | undefined;
      readonly downloads: number | null | undefined;
      readonly likes: number | null | undefined;
      readonly metricDate: string;
      readonly purchases: number | null | undefined;
      readonly revenue: number | null | undefined;
      readonly searchImpressions: number | null | undefined;
      readonly views: number | null | undefined;
    } | null | undefined> | null | undefined;
    readonly performanceScore: number | null | undefined;
    readonly totalDownloads: number | null | undefined;
    readonly totalLikes: number | null | undefined;
    readonly totalPurchases: number | null | undefined;
    readonly totalRevenue: number | null | undefined;
    readonly totalViews: number | null | undefined;
  } | null | undefined;
};
export type AnalyticsQuery = {
  response: AnalyticsQuery$data;
  variables: AnalyticsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "assetId"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "assetId",
        "variableName": "assetId"
      }
    ],
    "concreteType": "AssetAnalyticsType",
    "kind": "LinkedField",
    "name": "assetAnalytics",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "totalViews",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "totalLikes",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "totalDownloads",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "totalPurchases",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "totalRevenue",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "performanceScore",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "AssetMetricsType",
        "kind": "LinkedField",
        "name": "dailyMetrics",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "assetId",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "metricDate",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "views",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "likes",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "downloads",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "purchases",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "revenue",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "searchImpressions",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "conversionRate",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "AnalyticsQuery",
    "selections": (v1/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "AnalyticsQuery",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "7b69fa7354e3055711f9d9848d7df23e",
    "id": null,
    "metadata": {},
    "name": "AnalyticsQuery",
    "operationKind": "query",
    "text": "query AnalyticsQuery(\n  $assetId: String!\n) {\n  assetAnalytics(assetId: $assetId) {\n    totalViews\n    totalLikes\n    totalDownloads\n    totalPurchases\n    totalRevenue\n    performanceScore\n    dailyMetrics {\n      assetId\n      metricDate\n      views\n      likes\n      downloads\n      purchases\n      revenue\n      searchImpressions\n      conversionRate\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "1efc42b189c996695d8897cc765e0fb5";

export default node;
