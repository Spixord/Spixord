/**
 * @generated SignedSource<<dffac4630bb56fdddd0505d94383d8ab>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type StudioScreenQuery$variables = Record<PropertyKey, never>;
export type StudioScreenQuery$data = {
  readonly myAssets: ReadonlyArray<{
    readonly assetId: string;
    readonly isPublished: boolean | null | undefined;
    readonly mainModelFile: {
      readonly downloadUrl: string | null | undefined;
    } | null | undefined;
    readonly previewImage: {
      readonly downloadUrl: string | null | undefined;
    } | null | undefined;
    readonly price: number | null | undefined;
    readonly status: string | null | undefined;
    readonly title: string;
  } | null | undefined> | null | undefined;
};
export type StudioScreenQuery = {
  response: StudioScreenQuery$data;
  variables: StudioScreenQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "downloadUrl",
    "storageKey": null
  }
],
v1 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "AssetType",
    "kind": "LinkedField",
    "name": "myAssets",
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
        "name": "title",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "status",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "isPublished",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "price",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FileType",
        "kind": "LinkedField",
        "name": "previewImage",
        "plural": false,
        "selections": (v0/*: any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FileType",
        "kind": "LinkedField",
        "name": "mainModelFile",
        "plural": false,
        "selections": (v0/*: any*/),
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "StudioScreenQuery",
    "selections": (v1/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "StudioScreenQuery",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "3e194144cb631ea026c125ca8a1265c1",
    "id": null,
    "metadata": {},
    "name": "StudioScreenQuery",
    "operationKind": "query",
    "text": "query StudioScreenQuery {\n  myAssets {\n    assetId\n    title\n    status\n    isPublished\n    price\n    previewImage {\n      downloadUrl\n    }\n    mainModelFile {\n      downloadUrl\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "dc407afab70e843a22041510316109f0";

export default node;
