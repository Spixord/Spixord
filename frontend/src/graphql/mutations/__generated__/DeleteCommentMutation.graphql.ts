/**
 * @generated SignedSource<<328df31037c8466401d3820be7a696ee>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeleteCommentInput = {
  commentId: string;
};
export type DeleteCommentMutation$variables = {
  input: DeleteCommentInput;
};
export type DeleteCommentMutation$data = {
  readonly deleteComment: {
    readonly error: string | null | undefined;
    readonly success: boolean;
  };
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
    "concreteType": "DeleteCommentResponse",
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
    "cacheID": "5a9ce0b89cb62542382e05392be3f0f4",
    "id": null,
    "metadata": {},
    "name": "DeleteCommentMutation",
    "operationKind": "mutation",
    "text": "mutation DeleteCommentMutation(\n  $input: DeleteCommentInput!\n) {\n  deleteComment(input: $input) {\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "6cfc1c951c7fdd8c155029f94652631d";

export default node;
