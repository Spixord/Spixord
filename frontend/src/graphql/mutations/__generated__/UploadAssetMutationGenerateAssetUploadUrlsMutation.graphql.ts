/**
 * @generated SignedSource<<3b91007cfbfc071db59b974758348a9d>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type GenerateAssetUploadUrlsInput = {
  assetType: string;
  category?: string | null | undefined;
  description?: string | null | undefined;
  files: ReadonlyArray<FileUploadInput>;
  format?: string | null | undefined;
  polyCount?: number | null | undefined;
  previewImage: FileUploadInput;
  resolution?: string | null | undefined;
  tags?: ReadonlyArray<string> | null | undefined;
  title: string;
};
export type FileUploadInput = {
  contentType: string;
  filename: string;
  isPrimary?: boolean;
  purpose: string;
  size: number;
};
export type UploadAssetMutationGenerateAssetUploadUrlsMutation$variables = {
  input: GenerateAssetUploadUrlsInput;
};
export type UploadAssetMutationGenerateAssetUploadUrlsMutation$data = {
  readonly generateAssetUploadUrls: {
    readonly assetId: string | null | undefined;
    readonly error: string | null | undefined;
    readonly fileKeys: ReadonlyArray<string> | null | undefined;
    readonly previewFileKey: string | null | undefined;
    readonly previewUploadUrl: string | null | undefined;
    readonly uploadUrls: ReadonlyArray<string> | null | undefined;
  };
};
export type UploadAssetMutationGenerateAssetUploadUrlsMutation = {
  response: UploadAssetMutationGenerateAssetUploadUrlsMutation$data;
  variables: UploadAssetMutationGenerateAssetUploadUrlsMutation$variables;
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
    "concreteType": "GenerateAssetUploadUrlsResponse",
    "kind": "LinkedField",
    "name": "generateAssetUploadUrls",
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
        "name": "uploadUrls",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "fileKeys",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "previewUploadUrl",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "previewFileKey",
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
    "name": "UploadAssetMutationGenerateAssetUploadUrlsMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "UploadAssetMutationGenerateAssetUploadUrlsMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "c85c834820c3648619c5ea9d17481385",
    "id": null,
    "metadata": {},
    "name": "UploadAssetMutationGenerateAssetUploadUrlsMutation",
    "operationKind": "mutation",
    "text": "mutation UploadAssetMutationGenerateAssetUploadUrlsMutation(\n  $input: GenerateAssetUploadUrlsInput!\n) {\n  generateAssetUploadUrls(input: $input) {\n    assetId\n    uploadUrls\n    fileKeys\n    previewUploadUrl\n    previewFileKey\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "a38ff6063c21486b49ff129c8cbd5e8b";

export default node;
