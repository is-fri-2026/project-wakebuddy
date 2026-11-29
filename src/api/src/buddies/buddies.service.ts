import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BuddyLink, User } from '@prisma/client';
import { fieldError } from '../common/problem-details';
import { PrismaService } from '../prisma/prisma.service';
import { BuddyLinkDto } from './dto/buddy.dto';

type LinkWithUsers = BuddyLink & { requester: User; buddy: User };

function toDto(link: LinkWithUsers, me: string): BuddyLinkDto {
  const outgoing = link.requesterId === me;
  const other = outgoing ? link.buddy : link.requester;
  return {
    id: link.id,
    status: link.status,
    direction: outgoing ? 'outgoing' : 'incoming',
    person: { id: other.id, email: other.email, displayName: other.displayName },
    createdAt: link.createdAt.toISOString(),
  };
}

@Injectable()
export class BuddiesService {
  constructor(private readonly prisma: PrismaService) {}

  async invite(me: string, email: string): Promise<BuddyLinkDto> {
    const target = await this.prisma.user.findUnique({ where: { email } });
    if (!target) throw fieldError('email', 'No WakeBuddy user has that email');
    if (target.id === me) throw fieldError('email', 'You cannot be your own buddy');

    const existing = await this.prisma.buddyLink.findFirst({
      where: { OR: [{ requesterId: me, buddyId: target.id }, { requesterId: target.id, buddyId: me }] },
    });
    if (existing) throw new ConflictException('A buddy link with this user already exists');

    const link = await this.prisma.buddyLink.create({
      data: { requesterId: me, buddyId: target.id },
      include: { requester: true, buddy: true },
    });
    return toDto(link, me);
  }

  async list(me: string): Promise<BuddyLinkDto[]> {
    const links = await this.prisma.buddyLink.findMany({
      where: { OR: [{ requesterId: me }, { buddyId: me }] },
      include: { requester: true, buddy: true },
      orderBy: { createdAt: 'desc' },
    });
    return links.map((l) => toDto(l, me));
  }

  /** Only the invited user can accept. Anyone else gets 404 so link ids cannot be probed. */
  async accept(me: string, id: string): Promise<BuddyLinkDto> {
    const link = await this.prisma.buddyLink.findFirst({ where: { id, buddyId: me }, include: { requester: true, buddy: true } });
    if (!link) throw new NotFoundException('Buddy link not found');
    if (link.status === 'accepted') return toDto(link, me);
    return toDto(
      await this.prisma.buddyLink.update({ where: { id }, data: { status: 'accepted' }, include: { requester: true, buddy: true } }),
      me,
    );
  }

  /** Either person can remove the link (decline an invite or end a buddy relationship). */
  async remove(me: string, id: string): Promise<void> {
    const result = await this.prisma.buddyLink.deleteMany({ where: { id, OR: [{ requesterId: me }, { buddyId: me }] } });
    if (result.count === 0) throw new NotFoundException('Buddy link not found');
  }
}
