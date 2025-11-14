/**
 * @generated SignedSource<<11dd0b89248037fd25047d32c82ce171>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DownloadTypeEnum = "FREE" | "NO" | "STORE" | "%future added value";
export type LicenseTypeEnum = "CC0" | "CC_BY" | "CC_BY_NC" | "CC_BY_NC_ND" | "CC_BY_NC_SA" | "CC_BY_ND" | "CC_BY_SA" | "CUSTOM" | "EDITORIAL" | "PERSONAL" | "PERSONAL_COMMERCIAL" | "ROYALTY_FREE_EXTENDED" | "ROYALTY_FREE_STANDARD" | "%future added value";
export type PublishAssetMutationInput = {
  assetId: string;
  clientMutationId?: string | null | undefined;
  price?: number | null | undefined;
};
export type PublishAssetMutation$variables = {
  input: PublishAssetMutationInput;
};
export type PublishAssetMutation$data = {
  readonly publishAsset: {
    readonly asset: {
      readonly assetId: string;
      readonly assetType: string | null | undefined;
      readonly category: string | null | undefined;
      readonly description: string | null | undefined;
      readonly downloadType: DownloadTypeEnum | null | undefined;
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
      readonly format: string | null | undefined;
      readonly isPublished: boolean | null | undefined;
      readonly licenseDetails: {
        readonly attributionRequired: boolean;
        readonly commercialUseAllowed: boolean;
        readonly customLicenseText: string | null | undefined;
        readonly licenseType: LicenseTypeEnum;
        readonly modificationsAllowed: boolean;
        readonly redistributionAllowed: boolean;
        readonly restrictions: ReadonlyArray<string | null | undefined> | null | undefined;
      } | null | undefined;
      readonly mainModelFile: {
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
      } | null | undefined;
      readonly polyCount: number | null | undefined;
      readonly previewImage: {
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
      } | null | undefined;
      readonly price: number | null | undefined;
      readonly resolution: string | null | undefined;
      readonly status: string | null | undefined;
      readonly tags: ReadonlyArray<string | null | undefined> | null | undefined;
      readonly title: string;
      readonly totalFiles: number | null | undefined;
      readonly updatedAt: string | null | undefined;
      readonly uploadedAt: string | null | undefined;
      readonly uploadedBy: string | null | undefined;
    } | null | undefined;
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type PublishAssetMutation = {
  response: PublishAssetMutation$data;
  variables: PublishAssetMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uploadedAt",
  "storageKey": null
},
v2 = [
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
  (v1/*: any*/),
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "isPrimary",
    "storageKey": null
  },
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "downloadUrl",
    "storageKey": null
  }
],
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "PublishAssetMutationPayload",
    "kind": "LinkedField",
    "name": "publishAsset",
    "plural": false,
    "selections": [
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
            "name": "resolution",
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
            "name": "uploadedBy",
            "storageKey": null
          },
          (v1/*: any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "updatedAt",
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
            "name": "assetType",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "downloadType",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "LicenseDetailsType",
            "kind": "LinkedField",
            "name": "licenseDetails",
            "plural": false,
            "selections": [
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "licenseType",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "customLicenseText",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "attributionRequired",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "commercialUseAllowed",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "modificationsAllowed",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "redistributionAllowed",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "restrictions",
                "storageKey": null
              }
            ],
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
            "name": "files",
            "plural": true,
            "selections": (v2/*: any*/),
            "storageKey": null
          }
        ],
        "storageKey": null
      },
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
    "name": "PublishAssetMutation",
    "selections": (v3/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "PublishAssetMutation",
    "selections": (v3/*: any*/)
  },
  "params": {
    "cacheID": "ef7f329ecda37417529df14dd74fc71d",
    "id": null,
    "metadata": {},
    "name": "PublishAssetMutation",
    "operationKind": "mutation",
    "text": "mutation PublishAssetMutation(\n  $input: PublishAssetMutationInput!\n) {\n  publishAsset(input: $input) {\n    asset {\n      assetId\n      title\n      description\n      format\n      polyCount\n      resolution\n      status\n      uploadedBy\n      uploadedAt\n      updatedAt\n      isPublished\n      price\n      tags\n      category\n      assetType\n      downloadType\n      licenseDetails {\n        licenseType\n        customLicenseText\n        attributionRequired\n        commercialUseAllowed\n        modificationsAllowed\n        redistributionAllowed\n        restrictions\n      }\n      totalFiles\n      mainModelFile {\n        fileId\n        name\n        originalName\n        fileType\n        contentType\n        size\n        s3Key\n        s3Bucket\n        uploadedAt\n        isPrimary\n        downloadUrl\n      }\n      previewImage {\n        fileId\n        name\n        originalName\n        fileType\n        contentType\n        size\n        s3Key\n        s3Bucket\n        uploadedAt\n        isPrimary\n        downloadUrl\n      }\n      files {\n        fileId\n        name\n        originalName\n        fileType\n        contentType\n        size\n        s3Key\n        s3Bucket\n        uploadedAt\n        isPrimary\n        downloadUrl\n      }\n    }\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "9d092a583624cdce1e9ccc70ff0a3354";

export default node;
