/**
 * @generated SignedSource<<fb0a88b7a75a1c55cdf2748e411b5984>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from 'relay-runtime';
export type UserFragment$data = {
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
    readonly ' $fragmentType': 'UserFragment';
};
export type UserFragment$key = {
    readonly ' $data'?: UserFragment$data;
    readonly ' $fragmentSpreads': FragmentRefs<'UserFragment'>;
};

const node: ReaderFragment = {
    argumentDefinitions: [],
    kind: 'Fragment',
    metadata: null,
    name: 'UserFragment',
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
    type: 'UserNode',
    abstractKey: null,
};

(node as any).hash = '3ad75bb6dce912788558b9e9fb3f8478';

export default node;
