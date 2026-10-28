import {z} from 'zod';
export const maximumMoney=9223372036854775807n;
export const minor=z.string().max(19).regex(/^(0|[1-9]\d*)$/).refine(v=>BigInt(v)<=maximumMoney,'MONEY_OVERFLOW');
export function bounded(value:bigint){if(value<0n||value>maximumMoney)throw new Error('MONEY_RANGE');return value;}
export function amount(value:unknown){return BigInt(minor.parse(value));}
