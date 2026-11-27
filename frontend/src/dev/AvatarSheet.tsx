import { AVATAR_IDS } from '@kaizze/shared';
import { Avatar } from '@/components/brand/Avatar';
import { CHARACTERS } from '@/components/brand/characters';

/** Folha de conferência dos personagens (apenas em desenvolvimento: /dev/avatares). */
export default function AvatarSheet() {
  return (
    <div style={{ padding: 32, display: 'grid', gridTemplateColumns: 'repeat(6, 150px)', gap: 24, background: '#0b0f1e' }}>
      {[...AVATAR_IDS, 'agente' as const].map((id) => (
        <div key={id} style={{ textAlign: 'center', color: '#ccd', fontFamily: 'sans-serif', fontSize: 13 }}>
          <Avatar id={id} size={150} />
          <div style={{ marginTop: 6 }}>{CHARACTERS[id].name}</div>
        </div>
      ))}
    </div>
  );
}
