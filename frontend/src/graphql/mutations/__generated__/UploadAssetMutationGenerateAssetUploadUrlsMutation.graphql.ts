/**
 * @generated SignedSource<<a987a13b35c3762617e1eafad83c4958>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type GenerateAssetUploadUrlsMutationInput = {
  category?: string | null | undefined;
  clientMutationId?: string | null | undefined;
  description?: string | null | undefined;
  files: ReadonlyArray<FileUploadInput | null | undefined>;
  format?: string | null | undefined;
  polyCount?: number | null | undefined;
  resolution?: string | null | undefined;
  tags?: ReadonlyArray<string | null | undefined> | null | undefined;
  title: string;
};
export type FileUploadInput = {
  contentType?: string | null | undefined;
  filename: string;
  isPrimary?: boolean | null | undefined;
  size?: number | null | undefined;
};
export type UploadAssetMutationGenerateAssetUploadUrlsMutation$variables = {
  input: GenerateAssetUploadUrlsMutationInput;
};
export type UploadAssetMutationGenerateAssetUploadUrlsMutation$data = {
  readonly generateAssetUploadUrls: {
    readonly assetId: string | null | undefined;
    readonly error: string | null | undefined;
    readonly fileKeys: ReadonlyArray<string | null | undefined> | null | undefined;
    readonly uploadUrls: ReadonlyArray<string | null | undefined> | null | undefined;
  } | null | undefined;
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
    "concreteType": "GenerateAssetUploadUrlsMutationPayload",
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
    "cacheID": "3e2835249e20ab751f69564c7614d8d3",
    "id": null,
    "metadata": {},
    "name": "UploadAssetMutationGenerateAssetUploadUrlsMutation",
    "operationKind": "mutation",
    "text": "mutation UploadAssetMutationGenerateAssetUploadUrlsMutation(\n  $input: GenerateAssetUploadUrlsMutationInput!\n) {\n  generateAssetUploadUrls(input: $input) {\n    assetId\n    uploadUrls\n    fileKeys\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "4af2f496aaf6860aa79573f7193a1f16";

export default node;
