import Play from 'reicon/icons/Play';
import Pause from 'reicon/icons/Pause';
import VolumeHigh from 'reicon/icons/VolumeHigh';
import VolumeLow from 'reicon/icons/VolumeLow';
import VolumeMute from 'reicon/icons/VolumeMute';
import Settings from 'reicon/icons/Settings';
import Pip from 'reicon/icons/Pip';
import ExitPip from 'reicon/icons/ExitPip';
import Fullscreen from 'reicon/icons/Fullscreen';
import ExitFullscreen from 'reicon/icons/ExitFullscreen';
import PlaybackSpeed from 'reicon/icons/PlaybackSpeed';
import Sliders from 'reicon/icons/Sliders';
import ChevronRight from 'reicon/icons/ChevronRight';
import ChevronLeft from 'reicon/icons/ChevronLeft';
import Check from 'reicon/icons/Check';
import Subtitles from 'reicon/icons/Subtitles';
import Screencast from 'reicon/icons/Screencast';

export const PLAYER_ICONS = {
  play: Play.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  pause: Pause.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeHigh: VolumeHigh.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeLow: VolumeLow.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  volumeMute: VolumeMute.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
  settings: Settings.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  pip: Pip.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  exitPip: ExitPip.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  fullscreen: Fullscreen.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  exitFullscreen: ExitFullscreen.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  speed: PlaybackSpeed.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  quality: Sliders.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  chevronRight: ChevronRight.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  chevronLeft: ChevronLeft.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  check: Check.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  subtitles: Subtitles.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  cast: Screencast.toSvg({ weight: 'Outline', size: '1em', color: 'currentColor' }),
  castActive: Screencast.toSvg({ weight: 'Filled', size: '1em', color: 'currentColor' }),
};
