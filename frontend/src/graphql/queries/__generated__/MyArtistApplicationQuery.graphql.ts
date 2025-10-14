/**
 * @generated SignedSource<<1d301062e29ffd507628f169bced2fa6>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ArtistApplicationsArtistRoleApplicationStatusChoices = "APPROVED" | "PENDING" | "REJECTED" | "%future added value";
export type MyArtistApplicationQuery$variables = Record<PropertyKey, never>;
export type MyArtistApplicationQuery$data = {
  readonly myArtistApplication: {
    readonly appliedAt: any;
    readonly contactNumber: string | null | undefined;
    readonly description: string;
    readonly email: string;
    readonly experienceYears: number;
    readonly governmentIdUrl: string | null | undefined;
    readonly id: string;
    readonly legalName: string;
    readonly portfolioLink: string;
    readonly reviewedAt: any | null | undefined;
    readonly socialMediaLinks: any;
    readonly specialization: string;
    readonly status: ArtistApplicationsArtistRoleApplicationStatusChoices;
  } | null | undefined;
};
export type MyArtistApplicationQuery = {
  response: MyArtistApplicationQuery$data;
  variables: MyArtistApplicationQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "ArtistRoleApplicationNode",
    "kind": "LinkedField",
    "name": "myArtistApplication",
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
        "name": "status",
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
        "name": "email",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "contactNumber",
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
        "name": "socialMediaLinks",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "experienceYears",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "specialization",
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
        "name": "appliedAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "reviewedAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "governmentIdUrl",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "MyArtistApplicationQuery",
    "selections": (v0/*: any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "MyArtistApplicationQuery",
    "selections": (v0/*: any*/)
  },
  "params": {
    "cacheID": "15d02d7abd76df3e5909cf186eecc3a9",
    "id": null,
    "metadata": {},
    "name": "MyArtistApplicationQuery",
    "operationKind": "query",
    "text": "query MyArtistApplicationQuery {\n  myArtistApplication {\n    id\n    status\n    legalName\n    email\n    contactNumber\n    portfolioLink\n    socialMediaLinks\n    experienceYears\n    specialization\n    description\n    appliedAt\n    reviewedAt\n    governmentIdUrl\n  }\n}\n"
  }
};
})();

(node as any).hash = "fd1b371acdfcbe04c24d853ca34e23de";

export default node;
