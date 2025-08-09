/**
 * @generated SignedSource<<033e26342e19668c9cb915a008e9a985>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AssetDetailQuery$variables = {
  id: string;
};
export type AssetDetailQuery$data = {
  readonly asset: {
    readonly assetId: string;
    readonly category: string | null | undefined;
    readonly description: string | null | undefined;
    readonly files: ReadonlyArray<{
      readonly downloadUrl: string | null | undefined;
      readonly fileId: string;
      readonly fileType: string;
      readonly name: string;
      readonly s3Key: string;
    } | null | undefined> | null | undefined;
    readonly format: string | null | undefined;
    readonly isPublished: boolean | null | undefined;
    readonly mainModelFile: {
      readonly downloadUrl: string | null | undefined;
    } | null | undefined;
    readonly polyCount: number | null | undefined;
    readonly previewImage: {
      readonly downloadUrl: string | null | undefined;
    } | null | undefined;
    readonly price: number | null | undefined;
    readonly status: string | null | undefined;
    readonly tags: ReadonlyArray<string | null | undefined> | null | undefined;
    readonly title: string;
    readonly totalFiles: number | null | undefined;
    readonly uploadedAt: string | null | undefined;
  } | null | undefined;
};
export type AssetDetailQuery = {
  response: AssetDetailQuery$data;
  variables: AssetDetailQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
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
        "name": "assetId",
        "variableName": "id"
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
        "name": "format",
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
        "name": "tags",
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
        "name": "uploadedAt",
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
        "kind": "ScalarField",
        "name": "totalFiles",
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
            "name": "fileType",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "s3Key",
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
    "name": "AssetDetailQuery",
    "selections": (v3/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "AssetDetailQuery",
    "selections": (v3/*: any*/)
  },
  "params": {
    "cacheID": "00a32696b0b5c984aa4998df583ffa65",
    "id": null,
    "metadata": {},
    "name": "AssetDetailQuery",
    "operationKind": "query",
    "text": "query AssetDetailQuery(\n  $id: String!\n) {\n  asset(assetId: $id) {\n    assetId\n    title\n    description\n    format\n    polyCount\n    status\n    isPublished\n    price\n    tags\n    category\n    uploadedAt\n    previewImage {\n      downloadUrl\n    }\n    mainModelFile {\n      downloadUrl\n    }\n    totalFiles\n    files {\n      fileId\n      name\n      fileType\n      s3Key\n      downloadUrl\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "113996b8f2f644486f21b0daaa30a2e0";

export default node;
