import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { Text } from './Text';
import { colors, gutter, radius, shadows, space } from './tokens';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Read out for the area outside the sheet, which closes it. */
  closeLabel: string;
  /** Leave it out when the content has its own heading. */
  title?: string;
  children?: ReactNode;
}

export function BottomSheet({ visible, onClose, closeLabel, title, children }: BottomSheetProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
        />
        <View style={[styles.sheet, { paddingBottom: Math.max(bottom + space.sm, space.xxxl) }]}>
          <View style={styles.grabber} />
          {title ? (
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  message: string;
  closeLabel: string;
  /** The safe choice. It is the prominent button and also what closing means. */
  keepLabel: string;
  confirmLabel: string;
  onKeep: () => void;
  onConfirm: () => void;
  loading?: boolean;
  /** Extra input, such as the password needed to delete an account. */
  children?: ReactNode;
}

export function ConfirmSheet(props: ConfirmSheetProps) {
  return (
    <BottomSheet
      visible={props.visible}
      onClose={props.onKeep}
      closeLabel={props.closeLabel}
      title={props.title}
    >
      <Text color="steel">{props.message}</Text>
      {props.children}
      <Button title={props.keepLabel} onPress={props.onKeep} />
      <Button
        title={props.confirmLabel}
        variant="destructive"
        loading={props.loading}
        onPress={props.onConfirm}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.white,
    borderTopStartRadius: radius.sheet,
    borderTopEndRadius: radius.sheet,
    paddingTop: space.md,
    paddingHorizontal: gutter,
    gap: space.lg,
    boxShadow: shadows.sheet,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.silver,
  },
});
