/**
 * @generated SignedSource<<e5537c1b0e659eb7e3105312ff392d39>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeleteCommentMutationInput = {
  clientMutationId?: string | null | undefined;
  commentId: string;
};
export type DeleteCommentMutation$variables = {
  input: DeleteCommentMutationInput;
};
export type DeleteCommentMutation$data = {
  readonly deleteComment: {
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type DeleteCommentMutation = {
  response: DeleteCommentMutation$data;
  variables: DeleteCommentMutation$variables;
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
    "concreteType": "DeleteCommentMutationPayload",
    "kind": "LinkedField",
    "name": "deleteComment",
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
    "name": "DeleteCommentMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "DeleteCommentMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "2c466d4813af22f0ac98731a5e716781",
    "id": null,
    "metadata": {},
    "name": "DeleteCommentMutation",
    "operationKind": "mutation",
    "text": "mutation DeleteCommentMutation(\n  $input: DeleteCommentMutationInput!\n) {\n  deleteComment(input: $input) {\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "82bd6d054a042565f86bfb569c88f389";

export default node;
