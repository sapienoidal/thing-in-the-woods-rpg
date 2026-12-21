import './shared/styles/host.css';
import { GameHost, GameRegistry } from './shared/host';
import { HOSTED_GAMES } from './games';

const registry = new GameRegistry();
for (const game of HOSTED_GAMES) {
  registry.register(game);
}

const mountHost = () => {
  const hostRoot = document.getElementById('host-root');
  if (!hostRoot) {
    throw new Error('Missing #host-root mount element in index.html');
  }
  const host = new GameHost(registry, hostRoot);
  host.bootFromURL();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountHost);
} else {
  mountHost();
}
