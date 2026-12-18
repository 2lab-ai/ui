// The kinds are the wall's: re-exported here so this subpath stands alone (the root's `export *` sees one binding).
export { GREEBLE_INSTRUMENT_KINDS, type GreebleInstrumentKind } from '../greeble/engine/instruments';
export {
  type GreebleInstrumentData,
  greebleInstrumentKind,
  greebleInstrumentMinSize,
  UiGreebleInstrument,
} from './greeble-instrument';
