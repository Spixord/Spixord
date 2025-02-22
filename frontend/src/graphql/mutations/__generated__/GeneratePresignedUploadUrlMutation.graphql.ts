/**
 * @generated SignedSource<<c5b2887048c05761abcc147493363d08>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type GeneratePresignedUploadUrlMutationInput = {
  clientMutationId?: string | null | undefined;
  fileName: string;
  fileType: string;
};
export type GeneratePresignedUploadUrlMutation$variables = {
  input: GeneratePresignedUploadUrlMutationInput;
};
export type GeneratePresignedUploadUrlMutation$data = {
  readonly generatePresignedUploadUrl: {
    readonly error: string | null | undefined;
    readonly fileKey: string | null | undefined;
    readonly uploadUrl: string | null | undefined;
  } | null | undefined;
};
export type GeneratePresignedUploadUrlMutation = {
  response: GeneratePresignedUploadUrlMutation$data;
  variables: GeneratePresignedUploadUrlMutation$variables;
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
    "concreteType": "GeneratePresignedUploadUrlMutationPayload",
    "kind": "LinkedField",
    "name": "generatePresignedUploadUrl",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "uploadUrl",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "fileKey",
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
    "name": "GeneratePresignedUploadUrlMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "GeneratePresignedUploadUrlMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "822ed8d0d507be2bc3ca967a25ef756d",
    "id": null,
    "metadata": {},
    "name": "GeneratePresignedUploadUrlMutation",
    "operationKind": "mutation",
    "text": "mutation GeneratePresignedUploadUrlMutation(\n  $input: GeneratePresignedUploadUrlMutationInput!\n) {\n  generatePresignedUploadUrl(input: $input) {\n    uploadUrl\n    fileKey\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "654f52e2072cc6678e9c744d9bc07323";

export default node;
