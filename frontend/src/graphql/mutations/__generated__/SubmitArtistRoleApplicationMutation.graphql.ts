/**
 * @generated SignedSource<<cbdacb4ec9b2aa06a7503814e7ccbbaa>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ArtistApplicationsArtistRoleApplicationStatusChoices = "APPROVED" | "PENDING" | "REJECTED" | "%future added value";
export type SubmitArtistRoleApplicationInput = {
  clientMutationId?: string | null | undefined;
  contactNumber?: string | null | undefined;
  description: string;
  email: string;
  experienceYears: number;
  governmentIdKey: string;
  legalName: string;
  portfolioLink: string;
  socialMediaLinks: ReadonlyArray<string | null | undefined>;
  specialization: string;
};
export type SubmitArtistRoleApplicationMutation$variables = {
  input: SubmitArtistRoleApplicationInput;
};
export type SubmitArtistRoleApplicationMutation$data = {
  readonly submitArtistRoleApplication: {
    readonly application: {
      readonly appliedAt: any;
      readonly email: string;
      readonly id: string;
      readonly legalName: string;
      readonly portfolioLink: string;
      readonly status: ArtistApplicationsArtistRoleApplicationStatusChoices;
      readonly userId: any;
    } | null | undefined;
    readonly clientMutationId: string | null | undefined;
    readonly error: string | null | undefined;
    readonly success: boolean | null | undefined;
  } | null | undefined;
};
export type SubmitArtistRoleApplicationMutation = {
  response: SubmitArtistRoleApplicationMutation$data;
  variables: SubmitArtistRoleApplicationMutation$variables;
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
    "concreteType": "SubmitArtistRoleApplicationPayload",
    "kind": "LinkedField",
    "name": "submitArtistRoleApplication",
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
        "name": "clientMutationId",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "error",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "ArtistRoleApplicationNode",
        "kind": "LinkedField",
        "name": "application",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "appliedAt",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "email",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "legalName",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "portfolioLink",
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
            "name": "userId",
            "storageKey": null
          }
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
    "name": "SubmitArtistRoleApplicationMutation",
    "selections": (v1/*: any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "SubmitArtistRoleApplicationMutation",
    "selections": (v1/*: any*/)
  },
  "params": {
    "cacheID": "f4555d5b0154db948dca3090ed910be5",
    "id": null,
    "metadata": {},
    "name": "SubmitArtistRoleApplicationMutation",
    "operationKind": "mutation",
    "text": "mutation SubmitArtistRoleApplicationMutation(\n  $input: SubmitArtistRoleApplicationInput!\n) {\n  submitArtistRoleApplication(input: $input) {\n    success\n    clientMutationId\n    error\n    application {\n      id\n      appliedAt\n      email\n      legalName\n      portfolioLink\n      status\n      userId\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c203fe7a497d5ae3d8cf1e4018725106";

export default node;
