import type {
  AttachmentSource,
  InvitationAttachment,
} from '../manajemen-rapat/types';

export type { AttachmentSource, InvitationAttachment };

export interface RenstraDocument {
  id: string;
  judul: string;
  periode: string;
  keterangan?: string;
  lampiran: InvitationAttachment;
  createdAt: number;
  updatedAt: number;
}
