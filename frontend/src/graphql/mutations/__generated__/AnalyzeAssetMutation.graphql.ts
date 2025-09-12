/**
 * @generated SignedSource<<81abe66e4107385cbd65e0e55fa61e37>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AnalyzeAssetInput = {
  assetId: string;
};
export type AnalyzeAssetMutation$variables = {
  input: AnalyzeAssetInput;
};
export type AnalyzeAssetMutation$data = {
  readonly analyzeAsset: {
    readonly error: string | null | undefined;
    readonly result: {
      readonly json: any;
    } | null | undefined;
    readonly success: boolean;
  };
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
    "concreteType": "AnalyzeAssetResponse",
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
    "cacheID": "605aca4d29f5af2be31abe200a6d9ca7",
    "id": null,
    "metadata": {},
    "name": "AnalyzeAssetMutation",
    "operationKind": "mutation",
    "text": "mutation AnalyzeAssetMutation(\n  $input: AnalyzeAssetInput!\n) {\n  analyzeAsset(input: $input) {\n    success\n    error\n    result {\n      json\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "7bfcc3c0d75b7faf1f83635f8b6b8059";

export default node;
