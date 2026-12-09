/**
 * The given keys of a type, picked from it with each one made required.
 */
export type PickReq<Params, List extends keyof Params> = Required<Pick<Params, List>>;

/**
 * The given keys of a type, picked from it with each one made optional.
 */
export type PickOpt<Params, List extends keyof Params> = Partial<Pick<Params, List>>;

/**
 * The given keys of a type, picked from it with the keys of one list made required and the keys of
 * the other made optional.
 */
export type PickParams<Params, ReqList extends keyof Params, OptList extends keyof Params> = PickReq<Params, ReqList> &
  PickOpt<Params, OptList>;
