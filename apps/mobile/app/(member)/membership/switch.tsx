import { documentTypes, type DocumentType, type MembershipSwitch } from '@sportex/shared';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  Icon,
  MessageState,
  Text,
  colors,
  radius,
  space,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { api } from '../../../src/auth/session';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { isFileInvalid, pickDocument, uploadDocument } from '../../../src/member/documents';
import { SwitchSubmitted } from '../../../src/member/SwitchSubmitted';
import { Fact } from '../../../src/ui/Fact';
import { goBack, QueryView, Screen } from '../../../src/ui/Screen';

const groups = {
  yours: documentTypes.slice(0, 4),
  father: documentTypes.slice(4, 6),
  mother: documentTypes.slice(6),
} as const;

export default function Switch() {
  const { t } = useTranslation();
  const query = useQuery(queries.membershipSwitch);
  const { data } = query;
  if (data?.request?.status === 'PENDING') {
    return <SwitchSubmitted member={data} request={data.request} />;
  }
  return (
    <Screen title={t('switch.title')} onRefresh={query.refetch}>
      <QueryView query={query}>
        {(state) => {
          if (state.canSwitch) return <Form state={state} />;
          const why = state.type === 'MAIN' ? 'main' : 'young';
          return (
            <MessageState
              icon="star"
              title={t(`switch.${why}.title`)}
              message={t(`switch.${why}.text`)}
              action={{ label: t('common.back'), onPress: goBack }}
            />
          );
        }}
      </QueryView>
    </Screen>
  );
}

function Form({ state }: { state: MembershipSwitch }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [choosing, setChoosing] = useState<DocumentType | null>(null);
  const [agreed, setAgreed] = useState(false);
  const save = (next: MembershipSwitch) =>
    client.setQueryData(queries.membershipSwitch.queryKey, next);
  const upload = useMutation({
    mutationFn: async ({ type, from }: { type: DocumentType; from: 'photos' | 'files' }) => {
      const file = await pickDocument(from);
      return file && uploadDocument(type, file);
    },
    onSuccess: (next) => {
      if (!next) return;
      save(next);
      confirmed(t('common.saved'));
    },
  });
  const submit = useMutation({
    mutationFn: api.membership.submitSwitch,
    onSuccess: (next) => {
      save(next);
      confirmed(t('common.sent'));
      void client.invalidateQueries();
    },
  });
  const choose = (from: 'photos' | 'files') => {
    const type = choosing;
    setChoosing(null);
    if (type) upload.mutate({ type, from });
  };
  const { documents, request } = state;
  const count = t('switch.ofAll', { count: documents.length, total: documentTypes.length });
  const ready = documents.length === documentTypes.length && agreed;
  const uploading = upload.isPending ? upload.variables.type : null;
  return (
    <View style={{ gap: space.md }}>
      {request?.status === 'REJECTED' ? (
        <View style={styles.rejected}>
          <Text variant="label" color="red">
            {t('switch.rejected')}
          </Text>
          <Text variant="caption" color="red">
            {request.note}
          </Text>
        </View>
      ) : null}
      <Card style={{ gap: space.md }}>
        <Text variant="cardTitle" accessibilityRole="header">
          {t('switch.required')}
        </Text>
        <Text variant="caption" color="steel">
          {t('switch.requiredText')}
        </Text>
        {(Object.keys(groups) as (keyof typeof groups)[]).map((group) => (
          <View key={group} style={{ gap: space.md }}>
            <Text variant="row" accessibilityRole="header">
              {t(`switch.groups.${group}`)}
            </Text>
            <View style={styles.grid}>
              {groups[group].map((type) => {
                const file = documents.find((one) => one.type === type);
                const name = t(`switch.types.${type}`);
                const action = t(
                  uploading === type
                    ? 'switch.uploading'
                    : file
                      ? 'switch.replace'
                      : 'switch.upload',
                );
                return (
                  <Pressable
                    key={type}
                    accessibilityRole="button"
                    accessibilityLabel={[
                      group !== 'yours' && t(`switch.groups.${group}`),
                      name,
                      file ? t('switch.attached') : t('switch.noFile'),
                      action,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    aria-busy={uploading === type}
                    disabled={upload.isPending}
                    onPress={() => {
                      upload.reset();
                      setChoosing(type);
                    }}
                    style={[styles.tile, file && styles.tileOn]}
                  >
                    <View style={styles.tileTop}>
                      <Icon name="file" size={22} color={colors.ink} />
                      {uploading === type ? (
                        <ActivityIndicator color={colors.ink} />
                      ) : file ? (
                        <Badge label={t('switch.attached')} tone="success" />
                      ) : null}
                    </View>
                    <Text variant="label">{name}</Text>
                    <Text variant="caption" color="steel" numberOfLines={2}>
                      {file
                        ? t('switch.file', { name: file.fileName, size: megabytes(file.sizeBytes) })
                        : t('switch.noFile')}
                    </Text>
                    <Text variant="caption" color="ink">
                      {action}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        {upload.error ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {isFileInvalid(upload.error) ? t('switch.fileInvalid') : errorMessage(upload.error, t)}
          </Text>
        ) : null}
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="cardTitle" accessibilityRole="header">
          {t('switch.summary')}
        </Text>
        <Fact label={t('switch.current')} value={t('memberType.AFFILIATE')} />
        <Fact label={t('switch.new')} value={t('memberType.MAIN')} color="ink" />
        <Fact label={t('switch.documents')} value={count} />
        <View style={styles.note}>
          <Text variant="caption" color="ink">
            {t('switch.note')}
          </Text>
        </View>
        <Checkbox label={t('switch.confirm')} checked={agreed} onChange={setAgreed} />
        {submit.error ? (
          <Text variant="caption" color="red" accessibilityRole="alert">
            {errorMessage(submit.error, t)}
          </Text>
        ) : null}
        <Button
          title={t('switch.submit')}
          disabled={!ready || upload.isPending}
          loading={submit.isPending}
          onPress={() => submit.mutate()}
        />
        {ready ? null : (
          <Text variant="caption" color="steel" style={{ textAlign: 'center' }}>
            {t('switch.incomplete')}
          </Text>
        )}
      </Card>
      <BottomSheet
        visible={choosing !== null}
        onClose={() => setChoosing(null)}
        closeLabel={t('common.close')}
        title={t('switch.chooseTitle')}
      >
        <Text variant="caption" color="steel">
          {t('switch.requiredText')}
        </Text>
        <Button title={t('switch.photo')} onPress={() => choose('photos')} />
        <Button title={t('switch.document')} variant="secondary" onPress={() => choose('files')} />
      </BottomSheet>
    </View>
  );
}

const megabytes = (bytes: number) => Math.max(0.1, bytes / 1024 / 1024).toFixed(1);

const styles = StyleSheet.create({
  rejected: {
    gap: space.xs,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.redTint,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: space.sm,
    minHeight: 150,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  tileOn: { borderColor: colors.blue, backgroundColor: colors.tint },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
  },
  note: { padding: space.md, borderRadius: radius.md, backgroundColor: colors.tint },
});
