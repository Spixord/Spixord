/**
 * @generated SignedSource<<8643c5d3c4f53fb1ea1f4bf94f2900b9>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AnalyzeAssetMutationInput = {
  assetId: string;
  clientMutationId?: string | null | undefined;
};
export type AnalyzeAssetMutation$variables = {
  input: AnalyzeAssetMutationInput;
};
export type AnalyzeAssetMutation$data = {
  readonly analyzeAsset: {
    readonly error: string | null | undefined;
    readonly result: {
      readonly json: any | null | undefined;
    } | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type AnalyzeAssetMutation = {
  response: AnalyzeAssetMutation$data;
  variables: AnalyzeAssetMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "AnalyzeAssetMutationPayload",
    "kind": "LinkedField",
    "name": "analyzeAsset",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "success",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "error",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "AnalysisResultType",
        "kind": "LinkedField",
        "name": "result",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "json",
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
    "name": "AnalyzeAssetMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "AnalyzeAssetMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "c1542e5090fde3ad0905c3cc022ad4c3",
    "id": null,
    "metadata": {},
    "name": "AnalyzeAssetMutation",
    "operationKind": "mutation",
    "text": "mutation AnalyzeAssetMutation(\n  $input: AnalyzeAssetMutationInput!\n) {\n  analyzeAsset(input: $input) {\n    success\n    error\n    result {\n      json\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "d01a352055bc1d546c143e034bd2b71b";

export default node;
