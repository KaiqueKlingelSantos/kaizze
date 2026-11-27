import { useState } from 'react';
import { AVATAR_IDS, type AvatarId } from '@kaizze/shared';
import { storage } from '@/lib/storage';

/** Apelido e avatar lembrados entre visitas. */
export function useIdentity() {
  const saved = storage.identity.get();
  const [nickname, setNickname] = useState(saved?.nickname ?? '');
  const [avatar, setAvatar] = useState<AvatarId>(
    saved?.avatar ?? AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)]!,
  );
  const persist = () => storage.identity.set({ nickname: nickname.trim(), avatar });
  return { nickname, setNickname, avatar, setAvatar, persist };
}
