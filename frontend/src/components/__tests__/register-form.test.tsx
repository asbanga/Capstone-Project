import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { RegisterForm } from '@/components/register-form';

const onSubmit = jest.fn();

async function renderForm(props: Partial<ComponentProps<typeof RegisterForm>> = {}) {
  await render(
    <RegisterForm
      onSubmit={onSubmit}
      isLoading={false}
      error={null}
      onLogIn={jest.fn()}
      {...props}
    />,
  );
}

// Fills every field (valid by default) and presses Create account.
// Fills every field (valid by default) and presses Create account.
async function submitForm({
  name = 'Jane',
  email = 'jane@example.com',
  password = 'secret123',
  confirm = password,
}: { name?: string; email?: string; password?: string; confirm?: string } = {}) {
  await fireEvent.changeText(screen.getByLabelText('Display name'), name);
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.changeText(screen.getByLabelText('Confirm password'), confirm);
  await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
}

beforeEach(() => {
  onSubmit.mockReset();
});

test('submits the trimmed email and name with the password', async () => {
  await renderForm();

  await submitForm({ name: '  Jane ', email: ' jane@example.com ' });

  expect(onSubmit).toHaveBeenCalledWith('jane@example.com', 'secret123', 'Jane');
});

test('requires a display name', async () => {
  await renderForm();

  await submitForm({ name: '   ' });

  expect(screen.getByText('Enter your name')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('rejects a display name over 100 characters', async () => {
  await renderForm();

  await submitForm({ name: 'a'.repeat(101) });

  expect(screen.getByText('Name must be 100 characters or fewer')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('rejects an invalid email', async () => {
  await renderForm();

  await submitForm({ email: 'jane@' });

  expect(screen.getByText('Enter a valid email')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('rejects a password under 8 characters', async () => {
  await renderForm();

  await submitForm({ password: 'short' });

  expect(screen.getByText('Password must be at least 8 characters')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('rejects a password over 128 characters', async () => {
  await renderForm();

  await submitForm({ password: 'a'.repeat(129) });

  expect(screen.getByText('Password must be 128 characters or fewer')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('rejects passwords that do not match', async () => {
  await renderForm();

  await submitForm({ password: 'secret123', confirm: 'secret124' });

  expect(screen.getByText("Passwords don't match")).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('shows the server error', async () => {
  await renderForm({ error: 'An account with that email already exists' });

  expect(screen.getByText('An account with that email already exists')).toBeOnTheScreen();
});

test('disables the button while loading', async () => {
  await renderForm({ isLoading: true });

  expect(screen.getByRole('button')).toBeDisabled();
});
