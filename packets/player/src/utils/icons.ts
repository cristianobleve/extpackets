import Play from 'reicon/icons/Play';
import Pause from 'reicon/icons/Pause';
import VolumeHigh from 'reicon/icons/VolumeHigh';
import VolumeLow2 from 'reicon/icons/VolumeLow2';
import VolumeMute from 'reicon/icons/VolumeMute';
import VolumeSlash from 'reicon/icons/VolumeSlash';
import Settings2 from 'reicon/icons/Settings2';
import Pip from 'reicon/icons/Pip';
import ExitPip from 'reicon/icons/ExitPip';
import Fullscreen from 'reicon/icons/Fullscreen';
import ExitFullscreen from 'reicon/icons/ExitFullscreen';
import PlaybackSpeed from 'reicon/icons/PlaybackSpeed';
import Hd from 'reicon/icons/Hd';
import ChevronRight from 'reicon/icons/ChevronRight';
import ChevronLeft from 'reicon/icons/ChevronLeft';
import Check from 'reicon/icons/Check';
import Subtitles from 'reicon/icons/Subtitles';
import Screencast from 'reicon/icons/Screencast';

export const PLAYER_ICONS = {
  play: Play.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  pause: Pause.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeHigh: VolumeHigh.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeLow: VolumeLow2.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeZero: VolumeMute.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeMute: VolumeSlash.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  settings: Settings2.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  pip: Pip.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  exitPip: ExitPip.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  fullscreen: Fullscreen.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  exitFullscreen: ExitFullscreen.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  speed: PlaybackSpeed.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  quality: Hd.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  chevronRight: ChevronRight.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  chevronLeft: ChevronLeft.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  check: Check.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  subtitles: Subtitles.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  cast: Screencast.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  castActive: Screencast.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  loader: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke-opacity="0.25"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"/></svg>',
};
