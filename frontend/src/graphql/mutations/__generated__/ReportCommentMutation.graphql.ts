/**
 * @generated SignedSource<<5c0ecd1ee93ded0cdc4f9efd147081d3>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ReportCommentInput = {
  commentId: string;
  reason?: string | null | undefined;
};
export type ReportCommentMutation$variables = {
  input: ReportCommentInput;
};
export type ReportCommentMutation$data = {
  readonly reportComment: {
    readonly error: string | null | undefined;
    readonly success: boolean;
  };
};
export type ReportCommentMutation = {
  response: ReportCommentMutation$data;
  variables: ReportCommentMutation$variables;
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
    "concreteType": "ReportCommentResponse",
    "kind": "LinkedField",
    "name": "reportComment",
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
    "name": "ReportCommentMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "ReportCommentMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "44deddf502e96d87e877f3af3480b0de",
    "id": null,
    "metadata": {},
    "name": "ReportCommentMutation",
    "operationKind": "mutation",
    "text": "mutation ReportCommentMutation(\n  $input: ReportCommentInput!\n) {\n  reportComment(input: $input) {\n    success\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "4ae4d7466afaa95c38e9513d6b24ff3e";

export default node;
