import { useEffect } from 'react';
import { HubListenerProps, SuperTokensConfig } from '../RowndContext';

declare global {
  interface Window {
    _rphConfig: any;
  }
}

function setConfigValue(key: string, value: any) {
  if (!value) {
    return;
  }

  window?._rphConfig.push([key, value]);
}

// Safari throws a SecurityError on any localStorage access when site data is blocked.
function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Default API version for new SDK releases.
 * This controls which Hub features are enabled by default.
 */
const DEFAULT_API_VERSION = '2026-11-16';

export type HubScriptInjectorProps = {
  appKey: string;
  appVariantId?: string;
  stateListener: ({ state, api }: HubListenerProps) => void;
  supertokens: SuperTokensConfig;
  hubUrlOverride?: string;
  locationHash?: string;
  rootOrigin?: string;
  clientDomain?: string;
  postLoginRedirect?: string;
  postRegistrationUrl?: string;
  postSignOutRedirect?: string;
  apiVersion?: string;
};

// Grab the URL hash ASAP in case it contains an `rph_init` param
const locationHash =
  typeof window !== 'undefined' ? window?.location?.hash : void 0;

export default function HubScriptInjector({
  appKey,
  appVariantId,
  supertokens,
  hubUrlOverride,
  stateListener,
  apiVersion = DEFAULT_API_VERSION,
  locationHash: locationHashOverride,
  rootOrigin,
  clientDomain,
  postLoginRedirect,
  postRegistrationUrl,
  postSignOutRedirect,
}: HubScriptInjectorProps) {
  useEffect(() => {
    if (typeof window === 'undefined') {
      return; // compat with server-side rendering
    }

    const _rphConfig = (window._rphConfig = window._rphConfig || []);
    const baseUrl =
      readStorage('rph_base_url_override') ||
      hubUrlOverride ||
      'https://rownd-hub.supertokens.com';
    _rphConfig.push(['setBaseUrl', baseUrl]);

    setConfigValue('setAppKey', appKey);
    setConfigValue('setAppVariantId', appVariantId);
    setConfigValue('setStateListener', stateListener);
    setConfigValue('setLocationHash', locationHashOverride ?? locationHash);
    setConfigValue('setApiVersion', apiVersion);
    setConfigValue('setSupertokens', supertokens);

    const d = document,
      g = d.createElement('script'),
      m = d.createElement('script'),
      s = d.getElementsByTagName('script')[0];
    g.noModule = true;
    g.async = true;
    g.src = baseUrl + '/static/scripts/rph.js';
    m.type = 'module';
    m.async = true;
    m.src = baseUrl + '/static/scripts/rph.mjs';

    if (s?.parentNode) {
      s.parentNode.insertBefore(g, s);
      s.parentNode.insertBefore(m, s);
    } else {
      d.body.appendChild(g);
      d.body.appendChild(m);
    }

    if (readStorage('rph_log_level') === 'debug') {
      console.debug('[debug] hubConfig:', window._rphConfig);
    }

    Object.entries({
      rootOrigin,
      clientDomain,
      postLoginRedirect,
      postRegistrationUrl,
      postSignOutRedirect,
    }).forEach(([key, value]) => {
      setConfigValue(
        `set${key.charAt(0).toUpperCase() + key.substring(1)}`,
        value
      );
    });
  }, [
    appKey,
    appVariantId,
    supertokens,
    stateListener,
    locationHashOverride,
    hubUrlOverride,
    apiVersion,
    rootOrigin,
    clientDomain,
    postLoginRedirect,
    postRegistrationUrl,
    postSignOutRedirect,
  ]);

  return null;
}
