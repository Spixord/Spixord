/**
 * @generated SignedSource<<b03a7bc2eadf3ea1b7b08e0c9dd1f6d7>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CompleteAssetUploadInput = {
  assetId: string;
};
export type UploadAssetMutationCompleteAssetUploadMutation$variables = {
  input: CompleteAssetUploadInput;
};
export type UploadAssetMutationCompleteAssetUploadMutation$data = {
  readonly completeAssetUpload: {
    readonly asset: {
      readonly status: string | null | undefined;
    } | null | undefined;
    readonly error: string | null | undefined;
    readonly success: boolean;
  };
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
    "concreteType": "CompleteAssetUploadResponse",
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
    "cacheID": "28262acc86da3e5f17ea68a0661c16a2",
    "id": null,
    "metadata": {},
    "name": "UploadAssetMutationCompleteAssetUploadMutation",
    "operationKind": "mutation",
    "text": "mutation UploadAssetMutationCompleteAssetUploadMutation(\n  $input: CompleteAssetUploadInput!\n) {\n  completeAssetUpload(input: $input) {\n    success\n    error\n    asset {\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "d5d4d7f9896b7082203671e285139750";

export default node;
