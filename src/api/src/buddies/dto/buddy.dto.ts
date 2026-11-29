import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';

export class InviteBuddyDto {
  @ApiProperty({ example: 'friend@example.com', description: 'Email of a registered WakeBuddy user' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class BuddyPersonDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() displayName!: string;
}

export class BuddyLinkDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ['pending', 'accepted'] }) status!: string;
  @ApiProperty({ enum: ['outgoing', 'incoming'], description: 'outgoing: I invited them. incoming: they invited me.' }) direction!: string;
  @ApiProperty({ type: BuddyPersonDto, description: 'The other person in the link' }) person!: BuddyPersonDto;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
