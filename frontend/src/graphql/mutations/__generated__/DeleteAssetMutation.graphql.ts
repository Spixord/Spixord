/**
 * @generated SignedSource<<a07486bd76fdb4125a62709dd82a1d05>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeleteAssetMutationInput = {
  assetId: string;
  clientMutationId?: string | null | undefined;
};
export type DeleteAssetMutation$variables = {
  input: DeleteAssetMutationInput;
};
export type DeleteAssetMutation$data = {
  readonly deleteAsset: {
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type DeleteAssetMutation = {
  response: DeleteAssetMutation$data;
  variables: DeleteAssetMutation$variables;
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
    "concreteType": "DeleteAssetMutationPayload",
    "kind": "LinkedField",
    "name": "deleteAsset",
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
    "name": "DeleteAssetMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "DeleteAssetMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "1ebeef46f55e62b8fefb4babe347900f",
    "id": null,
    "metadata": {},
    "name": "DeleteAssetMutation",
    "operationKind": "mutation",
    "text": "mutation DeleteAssetMutation(\n  $input: DeleteAssetMutationInput!\n) {\n  deleteAsset(input: $input) {\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "94e113e0981bcb2c9525b2e38b466c5c";

export default node;
