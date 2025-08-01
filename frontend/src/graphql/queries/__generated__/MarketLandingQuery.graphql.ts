/**
 * @generated SignedSource<<3b628b826ec87fd34f27c789595e8e74>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type MarketLandingQuery$variables = {
  assetType: string;
};
export type MarketLandingQuery$data = {
  readonly assetsByType: ReadonlyArray<{
    readonly assetId: string;
    readonly category: string | null | undefined;
    readonly description: string | null | undefined;
    readonly files: ReadonlyArray<{
      readonly contentType: string;
      readonly downloadUrl: string | null | undefined;
      readonly fileId: string;
      readonly fileType: string;
      readonly isPrimary: boolean;
      readonly name: string;
      readonly originalName: string;
      readonly s3Bucket: string;
      readonly s3Key: string;
      readonly size: number;
      readonly uploadedAt: string;
    } | null | undefined> | null | undefined;
    readonly isPublished: boolean | null | undefined;
    readonly mainModelFile: {
      readonly downloadUrl: string | null | undefined;
    } | null | undefined;
    readonly polyCount: number | null | undefined;
    readonly previewImage: {
      readonly downloadUrl: string | null | undefined;
    } | null | undefined;
    readonly price: number | null | undefined;
    readonly resolution: string | null | undefined;
    readonly status: string | null | undefined;
    readonly tags: ReadonlyArray<string | null | undefined> | null | undefined;
    readonly title: string;
  } | null | undefined> | null | undefined;
};
export type MarketLandingQuery = {
  response: MarketLandingQuery$data;
  variables: MarketLandingQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "assetType"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "downloadUrl",
  "storageKey": null
},
v2 = [
  (v1/*: any*/)
],
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "assetType",
        "variableName": "assetType"
      }
    ],
    "concreteType": "AssetType",
    "kind": "LinkedField",
    "name": "assetsByType",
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
        "name": "description",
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
        "kind": "ScalarField",
        "name": "polyCount",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "resolution",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "category",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "tags",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FileType",
        "kind": "LinkedField",
        "name": "previewImage",
        "plural": false,
        "selections": (v2/*: any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FileType",
        "kind": "LinkedField",
        "name": "mainModelFile",
        "plural": false,
        "selections": (v2/*: any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FileType",
        "kind": "LinkedField",
        "name": "files",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "fileId",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "name",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "originalName",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "fileType",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "contentType",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "size",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "s3Key",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "s3Bucket",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "uploadedAt",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "isPrimary",
            "storageKey": null
          },
          (v1/*: any*/)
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
    "name": "MarketLandingQuery",
    "selections": (v3/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "MarketLandingQuery",
    "selections": (v3/*: any*/)
  },
  "params": {
    "cacheID": "de3375b05b518b2a952a5ebc64c91fc4",
    "id": null,
    "metadata": {},
    "name": "MarketLandingQuery",
    "operationKind": "query",
    "text": "query MarketLandingQuery(\n  $assetType: String!\n) {\n  assetsByType(assetType: $assetType) {\n    assetId\n    title\n    description\n    status\n    isPublished\n    price\n    polyCount\n    resolution\n    category\n    tags\n    previewImage {\n      downloadUrl\n    }\n    mainModelFile {\n      downloadUrl\n    }\n    files {\n      fileId\n      name\n      originalName\n      fileType\n      contentType\n      size\n      s3Key\n      s3Bucket\n      uploadedAt\n      isPrimary\n      downloadUrl\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "1cf73ac40d35cb92a61d0c48ae49712e";

export default node;
