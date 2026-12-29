import { ApiError } from '@sportex/shared';
import {
  Header,
  LoadingState,
  MessageState,
  Text,
  colors,
  gutter,
  radius,
  space,
  type SkeletonShape,
} from '@sportex/ui';
import { router } from 'expo-router';
import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../lib/error-message';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export interface ScreenProps {
  title: string;
  subtitle?: string;
  /** `tab` screens have a large title and no back button. */
  kind?: 'tab' | 'page';
  trailing?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** Stays at the bottom while the content scrolls, such as an `ActionBar`. */
  footer?: ReactNode;
  /** Where Back goes, when that is not the screen before. */
  onBack?: () => void;
  /** For a screen that scrolls to one of its own parts. */
  scroller?: Ref<ComponentRef<typeof ScrollView>>;
  children: ReactNode;
}

export function Screen({
  title,
  subtitle,
  kind = 'page',
  trailing,
  onRefresh,
  footer,
  onBack = goBack,
  scroller,
  children,
}: ScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const page = (
    <Scroller
      ref={scroller}
      onRefresh={onRefresh}
      top={insets.top + space.sm}
      bottom={(footer ? 0 : insets.bottom) + space.xxxl}
    >
      <Header
        title={title}
        subtitle={subtitle}
        back={kind === 'page' ? { label: t('common.back'), onPress: onBack } : undefined}
        trailing={trailing}
      />
      {children}
    </Scroller>
  );
  if (!footer) return page;
  return (
    <View style={styles.fill}>
      {page}
      {footer}
    </View>
  );
}

export function Scroller({
  ref,
  onRefresh,
  top,
  bottom,
  children,
}: {
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  onRefresh?: () => Promise<unknown>;
  top: number;
  bottom: number;
  children: ReactNode;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void onRefresh?.().finally(() => setRefreshing(false));
  };
  return (
    <ScrollView
      ref={ref}
      style={styles.fill}
      contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      refreshControl={
        onRefresh && (
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.blue} />
        )
      }
    >
      {children}
    </ScrollView>
  );
}

interface Query<T> {
  data: T | undefined;
  error: unknown;
  refetch: () => Promise<unknown>;
}

/** The loading, error and offline states of a screen, and its content once there is data. */
export function QueryView<T>({
  query: { data, error, refetch },
  shape,
  children,
}: {
  query: Query<T>;
  /** What the content looks like, for the grey shapes while it loads. */
  shape?: SkeletonShape;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  if (data !== undefined) {
    return (
      <>
        {error ? (
          <View accessibilityRole="alert" style={styles.stale}>
            <Text variant="caption" color="amber">
              {t('states.stale')}
            </Text>
          </View>
        ) : null}
        {children(data)}
      </>
    );
  }
  if (!error) return <LoadingState label={t('common.loading')} shape={shape} />;
  const code = error instanceof ApiError ? error.code : 'INTERNAL';
  const text =
    code === 'OFFLINE'
      ? { title: t('states.offline.title'), message: t('states.offline.message') }
      : code === 'NOT_FOUND'
        ? { title: t('states.notFound.title'), message: t('states.notFound.message') }
        : { title: t('states.error.title'), message: errorMessage(error, t) };
  return (
    <MessageState
      {...text}
      action={
        code === 'NOT_FOUND'
          ? { label: t('common.back'), onPress: goBack }
          : { label: t('common.retry'), onPress: () => void refetch() }
      }
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingHorizontal: gutter, gap: space.lg },
  stale: {
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.amberTint,
  },
});
