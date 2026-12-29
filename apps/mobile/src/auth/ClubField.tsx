import { BottomSheet, RadioOption, SelectField } from '@sportex/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

export interface ClubFieldProps {
  clubs: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}

export function ClubField({ clubs, value, onChange, error }: ClubFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SelectField
        roomy
        label={t('fields.club')}
        placeholder={t('signup.clubPlaceholder')}
        value={clubs.find((club) => club.id === value)?.name}
        error={error}
        onPress={() => setOpen(true)}
      />
      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        closeLabel={t('common.close')}
        title={t('signup.clubPlaceholder')}
      >
        <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ gap: 10 }}>
          {clubs.map((club) => (
            <RadioOption
              key={club.id}
              label={club.name}
              selected={club.id === value}
              onPress={() => {
                onChange(club.id);
                setOpen(false);
              }}
            />
          ))}
        </ScrollView>
      </BottomSheet>
    </>
  );
}
