/**
 * @generated SignedSource<<821107d067025dd7b9bb53d2953d98c9>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AssetAssetStatusChoices = "COMPLETED" | "FAILED" | "PROCESSING" | "%future added value";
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
      readonly id: string;
      readonly status: AssetAssetStatusChoices;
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
        "concreteType": "AssetNode",
        "kind": "LinkedField",
        "name": "asset",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          },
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
    "cacheID": "bdea915a9ecfc9c4825e919895e80b9f",
    "id": null,
    "metadata": {},
    "name": "UploadAssetMutationCompleteAssetUploadMutation",
    "operationKind": "mutation",
    "text": "mutation UploadAssetMutationCompleteAssetUploadMutation(\n  $input: CompleteAssetUploadMutationInput!\n) {\n  completeAssetUpload(input: $input) {\n    success\n    error\n    asset {\n      id\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "ea52c5b3d8be7b06de7f795d5d82af99";

export default node;
