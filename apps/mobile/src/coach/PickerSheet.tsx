import { BottomSheet, Icon, Text, colors, space, pressedStyle } from '@sportex/ui';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

export interface PickerOption {
  key: string;
  title: string;
  details?: string;
}

/** A sheet with one choice out of a list. Tapping an option closes it. */
export function PickerSheet(props: {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selected?: string;
  onSelect: (key: string) => void;
  onClose: () => void;
  /** For a choice that leads on to the next step. */
  keepOpen?: boolean;
}) {
  const { visible, title, options, selected, onSelect, onClose, keepOpen } = props;
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} closeLabel={t('common.close')} title={title}>
      <ScrollView accessibilityRole="radiogroup" style={{ maxHeight: 420 }}>
        {options.map((option, index) => {
          const on = option.key === selected;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityLabel={[option.title, option.details].filter(Boolean).join(', ')}
              aria-checked={on}
              onPress={() => {
                onSelect(option.key);
                if (!keepOpen) onClose();
              }}
              style={({ pressed }) => [
                styles.row,
                index > 0 && styles.line,
                pressed && pressedStyle,
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text variant="row">{option.title}</Text>
                {option.details ? (
                  <Text variant="caption" color="steel">
                    {option.details}
                  </Text>
                ) : null}
              </View>
              {on ? <Icon name="check" size={20} color={colors.blue} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingVertical: space.sm,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
});
