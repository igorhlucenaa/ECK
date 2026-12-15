import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from '@angular/fire/firestore';

export interface ClientListItem {
  id: string;
  name: string;
}

export interface ProjectListItem {
  id: string;
  name: string;
  clientId: string;
}

/** Clientes visíveis ao Admin Cliente / Viewer (getDoc) ou todos (Master). */
export async function loadClientListForScope(
  firestore: Firestore,
  isMaster: boolean,
  clientIds: string[]
): Promise<ClientListItem[]> {
  if (isMaster) {
    const snap = await getDocs(collection(firestore, 'clients'));
    return snap.docs.map((d) => ({
      id: d.id,
      name: String(d.data()['companyName'] || 'Cliente Sem Nome'),
    }));
  }
  if (clientIds.length === 0) {
    return [];
  }
  const snaps = await Promise.all(
    clientIds.map((id) => getDoc(doc(firestore, 'clients', id)))
  );
  return snaps
    .filter((s) => s.exists())
    .map((s) => ({
      id: s.id,
      name: String(s.data()!['companyName'] || 'Cliente Sem Nome'),
    }));
}

/** Projetos filtrados por clientId (Admin Cliente) ou todos (Master). */
export async function loadProjectsForClientScope(
  firestore: Firestore,
  isMaster: boolean,
  clientIds: string[]
): Promise<ProjectListItem[]> {
  const col = collection(firestore, 'projects');
  if (isMaster) {
    const snap = await getDocs(col);
    return snap.docs.map((d) => ({
      id: d.id,
      name: String(d.data()['name'] || 'Projeto Sem Nome'),
      clientId: String(d.data()['clientId'] || ''),
    }));
  }
  if (clientIds.length === 0) {
    return [];
  }
  const snap = await getDocs(query(col, where('clientId', 'in', clientIds)));
  return snap.docs.map((d) => ({
    id: d.id,
    name: String(d.data()['name'] || 'Projeto Sem Nome'),
    clientId: String(d.data()['clientId'] || ''),
  }));
}