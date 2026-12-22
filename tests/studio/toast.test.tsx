import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { toast, ToastProvider } from '@/components/ui/toast';

it('announces a brief failure separately from detailed inline feedback', async () => {
    render(
        <ToastProvider>
            <p role="alert">تعذّر حفظ إعدادات الصوت.</p>
        </ToastProvider>,
    );
    act(() => toast.error('تعذّر الحفظ', { description: 'راجع الحقول المحددة.' }));
    expect(await screen.findByText('تعذّر الحفظ')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق' }));
    await waitFor(() => expect(screen.queryByText('تعذّر الحفظ')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent('تعذّر حفظ إعدادات الصوت.');
});
