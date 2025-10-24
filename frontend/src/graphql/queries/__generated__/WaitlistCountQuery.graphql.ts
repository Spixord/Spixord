/**
 * @generated SignedSource<<ff53cfaca8060b6b6c5c38e15d476a59>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type WaitlistCountQuery$variables = Record<PropertyKey, never>;
export type WaitlistCountQuery$data = {
  readonly waitlistCount: number | null | undefined;
};
export type WaitlistCountQuery = {
  response: WaitlistCountQuery$data;
  variables: WaitlistCountQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "waitlistCount",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "WaitlistCountQuery",
    "selections": (v0/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "WaitlistCountQuery",
    "selections": (v0/*: any*/)
  },
  "params": {
    "cacheID": "d92f9baa0816181b16bf3dd1553dceaa",
    "id": null,
    "metadata": {},
    "name": "WaitlistCountQuery",
    "operationKind": "query",
    "text": "query WaitlistCountQuery {\n  waitlistCount\n}\n"
  }
};
})();

(node as any).hash = "67e6ec4071d13545979e03bf254d1e8d";

export default node;
