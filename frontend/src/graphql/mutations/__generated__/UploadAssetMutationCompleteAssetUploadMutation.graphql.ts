/**
 * @generated SignedSource<<a58ba554a8b6b916c6d84610da5b2e4b>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CompleteAssetUploadMutationInput = {
  assetId: string;
  clientMutationId?: string | null | undefined;
};
export type UploadAssetMutationCompleteAssetUploadMutation$variables = {
  input: CompleteAssetUploadMutationInput;
};
export type UploadAssetMutationCompleteAssetUploadMutation$data = {
  readonly completeAssetUpload: {
    readonly asset: {
      readonly status: string | null | undefined;
    } | null | undefined;
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type UploadAssetMutationCompleteAssetUploadMutation = {
  response: UploadAssetMutationCompleteAssetUploadMutation$data;
  variables: UploadAssetMutationCompleteAssetUploadMutation$variables;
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
    "concreteType": "CompleteAssetUploadMutationPayload",
    "kind": "LinkedField",
    "name": "completeAssetUpload",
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
        "concreteType": "AssetType",
        "kind": "LinkedField",
        "name": "asset",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "status",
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
    "name": "UploadAssetMutationCompleteAssetUploadMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "UploadAssetMutationCompleteAssetUploadMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "9873b90a430c80e024280a97d4d0e80e",
    "id": null,
    "metadata": {},
    "name": "UploadAssetMutationCompleteAssetUploadMutation",
    "operationKind": "mutation",
    "text": "mutation UploadAssetMutationCompleteAssetUploadMutation(\n  $input: CompleteAssetUploadMutationInput!\n) {\n  completeAssetUpload(input: $input) {\n    success\n    error\n    asset {\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "0c3e64963c5e7eb3ab37871f6a21bec0";

export default node;
