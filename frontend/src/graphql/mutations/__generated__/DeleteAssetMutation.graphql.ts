/**
 * @generated SignedSource<<80af3d655eca3e0b5405ba06f00af24f>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeleteAssetInput = {
  assetId: string;
};
export type DeleteAssetMutation$variables = {
  input: DeleteAssetInput;
};
export type DeleteAssetMutation$data = {
  readonly deleteAsset: {
    readonly error: string | null | undefined;
    readonly success: boolean;
  };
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
    "concreteType": "DeleteAssetResponse",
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
    "cacheID": "afdbffeaa4aad47cab7240670ef81070",
    "id": null,
    "metadata": {},
    "name": "DeleteAssetMutation",
    "operationKind": "mutation",
    "text": "mutation DeleteAssetMutation(\n  $input: DeleteAssetInput!\n) {\n  deleteAsset(input: $input) {\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "cb0d1f7cf2e0a4a333d829e7b5636f74";

export default node;
