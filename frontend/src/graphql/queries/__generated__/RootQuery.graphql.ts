/**
 * @generated SignedSource<<364fc1194bb10dacab561b0e598f317e>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RootQuery$variables = Record<PropertyKey, never>;
export type RootQuery$data = {
    readonly isAuthenticated: boolean | null | undefined;
    readonly me:
        | {
              readonly address: string;
              readonly company: string;
              readonly createdAt: any;
              readonly dateOfBirth: any;
              readonly email: string;
              readonly experience: number;
              readonly firstName: string;
              readonly gender: string;
              readonly id: string;
              readonly industry: string;
              readonly isActive: boolean;
              readonly isAdmin: boolean;
              readonly jobTitle: string;
              readonly lastName: string;
              readonly preferredLang: string;
              readonly updatedAt: any;
          }
        | null
        | undefined;
};
export type RootQuery = {
    response: RootQuery$data;
    variables: RootQuery$variables;
};

const node: ConcreteRequest = (function () {
    var v0 = [
        {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'isAuthenticated',
            storageKey: null,
        },
        {
            alias: null,
            args: null,
            concreteType: 'UserNode',
            kind: 'LinkedField',
            name: 'me',
            plural: false,
            selections: [
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'id',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'firstName',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'lastName',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'email',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'company',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'dateOfBirth',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'experience',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'address',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'gender',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'jobTitle',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'preferredLang',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'industry',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'isActive',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'isAdmin',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'createdAt',
                    storageKey: null,
                },
                {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'updatedAt',
                    storageKey: null,
                },
            ],
            storageKey: null,
        },
    ];
    return {
        fragment: {
            argumentDefinitions: [],
            kind: 'Fragment',
            metadata: null,
            name: 'RootQuery',
            selections: v0 /*: any*/,
            type: 'Query',
            abstractKey: null,
        },
        kind: 'Request',
        operation: {
            argumentDefinitions: [],
            kind: 'Operation',
            name: 'RootQuery',
            selections: v0 /*: any*/,
        },
        params: {
            cacheID: '2d2d3cae90a791d9ad283d7077f6eb56',
            id: null,
            metadata: {},
            name: 'RootQuery',
            operationKind: 'query',
            text: 'query RootQuery {\n  isAuthenticated\n  me {\n    id\n    firstName\n    lastName\n    email\n    company\n    dateOfBirth\n    experience\n    address\n    gender\n    jobTitle\n    preferredLang\n    industry\n    isActive\n    isAdmin\n    createdAt\n    updatedAt\n  }\n}\n',
        },
    };
})();

(node as any).hash = '8ddf0daa6653fa0ee10061133cdad6fb';

export default node;
