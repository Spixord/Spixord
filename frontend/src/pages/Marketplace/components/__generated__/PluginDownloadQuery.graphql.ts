/**
 * @generated SignedSource<<6c3369ad77ee4b771ce0569cb50d6c3d>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PluginDownloadQuery$variables = {
  assetId: string;
};
export type PluginDownloadQuery$data = {
  readonly asset: {
    readonly releases: ReadonlyArray<{
      readonly maxVersion: number;
      readonly version: string;
    } | null | undefined> | null | undefined;
  } | null | undefined;
};
export type PluginDownloadQuery = {
  response: PluginDownloadQuery$data;
  variables: PluginDownloadQuery$variables;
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
    "concreteType": "AssetType",
    "kind": "LinkedField",
    "name": "asset",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "PluginReleaseType",
        "kind": "LinkedField",
        "name": "releases",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "version",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "maxVersion",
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
    "name": "PluginDownloadQuery",
    "selections": (v1/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "PluginDownloadQuery",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "b96ee949b4259dee0464d7960236a532",
    "id": null,
    "metadata": {},
    "name": "PluginDownloadQuery",
    "operationKind": "query",
    "text": "query PluginDownloadQuery(\n  $assetId: String!\n) {\n  asset(assetId: $assetId) {\n    releases {\n      version\n      maxVersion\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "6803db17734d44538e2bcaf991564475";

export default node;
