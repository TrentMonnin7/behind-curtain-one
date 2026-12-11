import { Logo } from '../components/art';
import { TopBar } from '../components/chrome';
import { BackIcon, Curtains, GameButton, IconButton } from '../components/ui';

interface Props {
  onPlay: () => void;
  onRules: () => void;
  onExit?: () => void;
}

export function MenuScreen({ onPlay, onRules, onExit }: Props) {
  return (
    <div className="bco-screen bco-screen--velvet bco-menu">
      <div className="bco-stagefloor" aria-hidden="true" />
      <div className="bco-spot bco-spot--center" aria-hidden="true" />
      <Curtains state="open" frame />
      <TopBar
        left={onExit && (
          <IconButton label="Back to all games" onClick={onExit}>
            <BackIcon />
          </IconButton>
        )}
      />
      <main className="bco-menu__main">
        <Logo />
        <p className="bco-tagline">
          <span>ONE WORD. ONE GUESS.</span> <span>BIG POINTS.</span>
        </p>
        <div className="bco-menu__buttons">
          <GameButton variant="orange" size="xl" onClick={onPlay}>PLAY</GameButton>
          <GameButton variant="cream" size="lg" onClick={onRules}>RULES</GameButton>
        </div>
        <p className="bco-menu__footer">4+ PLAYERS • 2 TEAMS</p>
      </main>
    </div>
  );
}
