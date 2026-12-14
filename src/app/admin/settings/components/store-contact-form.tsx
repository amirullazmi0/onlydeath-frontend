'use client';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, LabelInput } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useMutationApiRequest from '@/hooks/react-query/useMutationApiRequest';
import useQueryApiRequest from '@/hooks/react-query/useQueryApiRequest';
import type { GlobalApiResponse } from '@/types/api/responses';
import type { StoreSettings } from '@/types/order';

const schema = yup.object().shape({
    whatsapp: yup
        .string()
        .trim()
        .default('')
        .matches(/^(\+?[1-9][0-9 -]{7,18}|0[0-9 -]{8,16})?$/, 'Use a number with country code, e.g. 6281234567890'),
    contact_email: yup.string().trim().default('').email('Invalid email'),
    notify_email: yup.string().trim().default('').email('Invalid email'),
    transfer_accounts: yup
        .array()
        .of(
            yup.object().shape({
                provider: yup.string().trim().required('Bank or wallet is required').max(50),
                number: yup.string().trim().required('Account number is required').max(100),
                holder: yup.string().trim().required('Account holder is required').max(100),
                currency: yup.mixed<'IDR' | 'USD'>().oneOf(['IDR', 'USD']).required(),
            }),
        )
        .max(10, 'Up to 10 accounts')
        .required(),
});

type FormData = yup.InferType<typeof schema>;

/** Where buyers reach the store, where admin notices go, and the manual transfer accounts. */
export default function StoreContactForm() {
    const { data, isSuccess } = useQueryApiRequest<GlobalApiResponse<StoreSettings>>({ key: 'store-settings' });
    const saved = data?.data;

    const {
        register,
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(schema),
        // Fills in once the saved settings arrive
        values: {
            whatsapp: saved?.whatsapp ?? '',
            contact_email: saved?.contact_email ?? '',
            notify_email: saved?.notify_email ?? '',
            transfer_accounts: saved?.transfer_accounts ?? [],
        },
    });
    const accounts = useFieldArray({ control, name: 'transfer_accounts' });

    const mutation = useMutationApiRequest<GlobalApiResponse<StoreSettings>, StoreSettings>({
        key: 'update-store-settings',
    });

    const onSubmit = (values: FormData) =>
        mutation.mutate({
            // Empty clears the setting, so the server env applies again
            whatsapp: values.whatsapp || null,
            contact_email: values.contact_email || null,
            notify_email: values.notify_email || null,
            transfer_accounts: values.transfer_accounts,
        });

    return (
        <section className="bg-white border border-black/10 p-5">
            <p className="text-xs font-bold uppercase tracking-widest">Contact & payment</p>
            <p className="mt-2 text-xs text-muted-foreground">
                Shown to buyers on the order page and in emails. Empty fields use the server defaults.
            </p>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                <div className="space-y-1.5">
                    <LabelInput>WhatsApp number (buyers chat with)</LabelInput>
                    <Input {...register('whatsapp')} inputMode="tel" placeholder="6281234567890" className="rounded-none" />
                    {errors.whatsapp && <p className="text-xs text-destructive">{errors.whatsapp.message}</p>}
                </div>
                <div className="space-y-1.5">
                    <LabelInput>Store email (shown to buyers)</LabelInput>
                    <Input {...register('contact_email')} type="email" placeholder="hello@onlydeathrecords.com" className="rounded-none" />
                    {errors.contact_email && <p className="text-xs text-destructive">{errors.contact_email.message}</p>}
                </div>
                <div className="space-y-1.5">
                    <LabelInput>Notification email (receives receipts and messages)</LabelInput>
                    <Input {...register('notify_email')} type="email" placeholder="admin@onlydeathrecords.com" className="rounded-none" />
                    {errors.notify_email && <p className="text-xs text-destructive">{errors.notify_email.message}</p>}
                </div>

                <div className="space-y-2">
                    <LabelInput>Transfer accounts</LabelInput>
                    <p className="text-xs text-muted-foreground">
                        Indonesian buyers only see IDR accounts. Buyers abroad see all of them, each with the amount in its
                        currency.
                    </p>
                    {accounts.fields.map((field, i) => {
                        const err = errors.transfer_accounts?.[i];
                        return (
                            <div key={field.id} className="border border-black/10 p-3 space-y-2">
                                <div className="grid grid-cols-[1fr_6rem_auto] gap-2">
                                    <Input {...register(`transfer_accounts.${i}.provider`)} placeholder="BCA, PayPal..." className="rounded-none" />
                                    <Controller
                                        control={control}
                                        name={`transfer_accounts.${i}.currency`}
                                        render={({ field: f }) => (
                                            <Select value={f.value} onValueChange={f.onChange}>
                                                <SelectTrigger className="rounded-none">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="IDR">IDR</SelectItem>
                                                    <SelectItem value="USD">USD</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => accounts.remove(i)}
                                        aria-label="Remove account"
                                        className="rounded-none border-black"
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                                <Input {...register(`transfer_accounts.${i}.number`)} placeholder="Account number or PayPal email" className="rounded-none font-mono" />
                                <Input {...register(`transfer_accounts.${i}.holder`)} placeholder="Account holder name" className="rounded-none" />
                                {(err?.provider || err?.number || err?.holder) && (
                                    <p className="text-xs text-destructive">
                                        {err.provider?.message ?? err.number?.message ?? err.holder?.message}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                    {accounts.fields.length < 10 && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => accounts.append({ provider: '', number: '', holder: '', currency: 'IDR' })}
                            className="rounded-none border-black text-xs font-bold uppercase"
                        >
                            <Plus /> Add account
                        </Button>
                    )}
                </div>

                {/* Saving before the current settings load would wipe them */}
                <Button
                    type="submit"
                    variant="primary"
                    disabled={!isSuccess || mutation.isPending}
                    className="rounded-none text-xs font-bold uppercase"
                >
                    {mutation.isPending ? <Spinner /> : 'Save'}
                </Button>
            </form>
        </section>
    );
}
