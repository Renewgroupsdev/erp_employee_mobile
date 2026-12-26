import { useCallback, useRef, useState } from 'react';

import { TagPerson } from '../model/chat.types';
import { ChatService } from '../service/chatService';

const NOBODY: TagPerson[] = [];

/** People who can be tagged in a branch group. Loaded when the user types the first "@". branchId null = no tagging. */
export const useTagPeople = (branchId: string | null) => {
  const [people, setPeople] = useState(NOBODY);
  const busy = useRef(false);
  const load = useCallback(async () => {
    if (!branchId || busy.current) {
      return;
    }
    busy.current = true;
    try {
      setPeople(await ChatService.taggable(branchId));
    } catch {
      busy.current = false; // the next letter tries again
    }
  }, [branchId]);
  return { people, load };
};
