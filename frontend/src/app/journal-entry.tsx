// JOURNAL ENTRY SCREEN
// TODO: Build the add/edit journal entry UI.
// Allow the user to set the status and add/edit notes.
// Use POST /journal for new entries (opened with a placeId param).
// Use PATCH /journal/{id} for existing entries (opened with an id param).



import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import JournalEntryCard from '@/components/journal-entry-card';


export default function JournalEntryScreen() {
  const { id, restaurantName, websiteUrl } = useLocalSearchParams<{
    id?: string;
    restaurantName?: string;
    websiteUrl?: string;
  }>();

  // --------------------------------------------------
  // FORM STATE
  // --------------------------------------------------

  const [website, setWebsite] = useState(websiteUrl ?? '');
  const [notes, setNotes] = useState('');

  // --------------------------------------------------
  // SAVE JOURNAL ENTRY
  // --------------------------------------------------

  const handleSave = () => {
    if (!restaurantName?.trim()) {
      Alert.alert(
        'Restaurant Required',
        'Please select a restaurant before creating an entry.'
      );
      return;
    }

    // Temporary frontend-only submission.
    // Backend integration will replace this section.

    const entry = {
      restaurantName: restaurantName.trim(),
      website: website.trim(),
      notes,
    };

    console.log('Journal entry ready for backend:', entry);

    Alert.alert(
      'Entry Ready',
      'Your journal entry is ready to be saved. Database integration will be added later.',
      [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]
    );
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* HEADER */}

          <View style={styles.header}>
            <Pressable
              style={styles.backButton}
              onPress={() => router.back()}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backText}>‹</Text>
            </Pressable>

            <Text style={styles.headerTitle}>
              {id ? 'Edit Journal' : 'Journal Entry'}
            </Text>

            <View style={styles.headerSpacer} />
          </View>

          {/* RESTAURANT NAME */}

          <View style={styles.restaurantSection}>
            <Pressable
              onPress={() => router.back()}
              style={styles.restaurantNameButton}
              accessibilityRole="button"
              accessibilityLabel="Tap to search for another restaurant"
            >
              <Text style={styles.restaurantName}>
                {restaurantName || 'Select Restaurant'}
              </Text>

              <View style={styles.searchHint}>
                <Text style={styles.clickIcon}>◎</Text>
                <Text style={styles.searchHintText}>
                  Tap to search
                </Text>
              </View>
            </Pressable>
          </View>

          {/* RESTAURANT WEBSITE / MENU */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Restaurant Website / Menu
            </Text>

            <View style={styles.websiteContainer}>
              <Text style={styles.websiteIcon}>🌐</Text>

              <TextInput
                style={styles.websiteInput}
                value={website}
                onChangeText={setWebsite}
                placeholder="Add restaurant website or menu link..."
                placeholderTextColor="#888888"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="done"
              />

              <Text style={styles.editIcon}>✎</Text>
            </View>

            <Text style={styles.helperText}>
              You can edit or remove this link at any time.
            </Text>
          </View>

          {/* JOURNAL TEXT AREA */}

          <View style={styles.journalSection}>
            <Text style={styles.sectionTitle}>
              Journal
            </Text>

            <View style={styles.journalContainer}>
              <View style={styles.journalHeader}>
                <Text style={styles.journalLabel}>
                  YOUR EXPERIENCE
                </Text>

                <Text style={styles.journalIcon}>✎</Text>
              </View>

              <TextInput
                style={styles.journalInput}
                value={notes}
                onChangeText={setNotes}
                placeholder={
                  'Write about your experience, what you ordered, what you enjoyed, or anything you want to remember...'
                }
                placeholderTextColor="#888888"
                multiline
                textAlignVertical="top"
                maxLength={5000}
              />

              <Text style={styles.characterCount}>
                {notes.length}/5000
              </Text>
            </View>
          </View>

          {/* SAVE AND CANCEL BUTTONS */}

          <View style={styles.actionContainer}>
            <Pressable
              style={styles.saveButton}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>
                Save Journal Entry
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelButton}
              onPress={() => router.back()}
            >
              <Text style={styles.cancelButtonText}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111111',
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  // Header

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 30,
  },

  backButton: {
    width: 36,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '300',
  },

  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },

  headerSpacer: {
    width: 36,
  },

  // Restaurant name

  restaurantSection: {
    marginBottom: 30,
  },

  restaurantNameButton: {
    alignSelf: 'flex-start',
    gap: 5,
  },

  restaurantName: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'left',
  },

  searchHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  clickIcon: {
    color: '#53A9FF',
    fontSize: 15,
  },

  searchHintText: {
    color: '#53A9FF',
    fontSize: 12,
  },

  // General sections

  section: {
    marginBottom: 30,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 13,
  },

  // Website

  websiteContainer: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 10,
    backgroundColor: '#191919',
    paddingHorizontal: 13,
    paddingVertical: 8,
  },

  websiteIcon: {
    fontSize: 19,
    marginRight: 10,
  },

  websiteInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    paddingVertical: 8,
  },

  editIcon: {
    color: '#53A9FF',
    fontSize: 22,
    marginLeft: 8,
  },

  helperText: {
    color: '#999999',
    fontSize: 11,
    marginTop: 8,
  },

  // Journal

  journalSection: {
    marginBottom: 25,
  },

  journalContainer: {
    minHeight: 220,
    borderWidth: 1,
    borderColor: '#777777',
    borderRadius: 10,
    backgroundColor: '#191919',
    padding: 13,
  },

  journalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  journalLabel: {
    color: '#AAAAAA',
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: '600',
  },

  journalIcon: {
    color: '#888888',
    fontSize: 19,
  },

  journalInput: {
    flex: 1,
    minHeight: 150,
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 22,
    padding: 0,
  },

  characterCount: {
    color: '#888888',
    fontSize: 10,
    textAlign: 'right',
    marginTop: 8,
  },

  // Actions

  actionContainer: {
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  // Save receives approximately 2/3 of the available width.

  saveButton: {
    flex: 2,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#888888',
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 10,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // Cancel receives approximately 1/3 of the available width.

  cancelButton: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#555555',
    borderRadius: 10,
  },

  cancelButtonText: {
    color: '#AAAAAA',
    fontSize: 13,
  },
});
