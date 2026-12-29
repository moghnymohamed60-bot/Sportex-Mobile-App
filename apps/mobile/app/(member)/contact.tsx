import { Button, MessageState, Card, Text, space } from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { queries } from '../../src/lib/queries';
import { QueryView, Screen } from '../../src/ui/Screen';

/** Figma has no frame for it. The details come from the club's settings. */
export default function Contact() {
  const { t } = useTranslation();
  const club = useQuery(queries.club);
  const [failed, setFailed] = useState(false);
  const open = (url: string) => {
    setFailed(false);
    Linking.openURL(url).catch(() => setFailed(true));
  };
  return (
    <Screen title={t('contact.title')} onRefresh={club.refetch}>
      <QueryView query={club}>
        {({ name, email, phone }) =>
          email || phone ? (
            <Card style={{ gap: space.md }}>
              <Text variant="title" accessibilityRole="header">
                {name}
              </Text>
              <Text color="steel">{t('contact.text')}</Text>
              {email ? (
                <>
                  <Text selectable variant="row">
                    {email}
                  </Text>
                  <Button title={t('contact.email')} onPress={() => open(`mailto:${email}`)} />
                </>
              ) : null}
              {phone ? (
                <>
                  <Text selectable variant="row">
                    {phone}
                  </Text>
                  <Button
                    title={t('contact.call')}
                    variant="secondary"
                    onPress={() => open(`tel:${phone.replace(/\s/g, '')}`)}
                  />
                </>
              ) : null}
              {failed ? (
                <Text variant="caption" color="red" accessibilityRole="alert">
                  {t('contact.failed')}
                </Text>
              ) : null}
            </Card>
          ) : (
            <MessageState icon="chat" title={name} message={t('contact.none')} />
          )
        }
      </QueryView>
    </Screen>
  );
}
