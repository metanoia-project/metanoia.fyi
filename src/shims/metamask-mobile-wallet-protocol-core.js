import * as ns from '../../node_modules/@metamask/mobile-wallet-protocol-core/dist/index.js';

const mod = ns.SessionStore ? ns : ns.default;

export const BaseClient = mod.BaseClient;
export const ClientState = mod.ClientState;
export const CONNECTION_MODES = mod.CONNECTION_MODES;
export const CryptoError = mod.CryptoError;
export const DEFAULT_SESSION_TTL = mod.DEFAULT_SESSION_TTL;
export const ErrorCode = mod.ErrorCode;
export const isValidConnectionMode = mod.isValidConnectionMode;
export const ProtocolError = mod.ProtocolError;
export const SessionError = mod.SessionError;
export const SessionStore = mod.SessionStore;
export const timingSafeEqual = mod.timingSafeEqual;
export const TransportError = mod.TransportError;
export const WebSocketTransport = mod.WebSocketTransport;
export default mod;
