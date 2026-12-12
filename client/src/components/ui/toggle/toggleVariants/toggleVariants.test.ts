import { describe, it, expect } from 'vitest';
import toggleVariants from './toggleVariants';

describe('toggleVariants', () => {
    it('applies default variants and size when no options are given', () => {
        const classes = toggleVariants();
        // default variant: bg-transparent
        expect(classes).toContain('bg-transparent');
        // default size: h-9 px-2 min-w-9
        expect(classes).toContain('h-9');
        expect(classes).toContain('px-2');
        expect(classes).toContain('min-w-9');
        // base classes always present
        expect(classes).toContain('inline-flex');
    });

    it('applies variant="default" classes without the outline border', () => {
        const classes = toggleVariants({ variant: 'default' });
        expect(classes).toContain('bg-transparent');
        expect(classes).not.toContain('border-input');
    });

    it('applies variant="outline" classes', () => {
        const classes = toggleVariants({ variant: 'outline' });
        expect(classes).toContain('border');
        expect(classes).toContain('border-input');
        expect(classes).toContain('hover:bg-accent');
    });

    it('applies size="sm" classes and drops the default h-9', () => {
        const classes = toggleVariants({ size: 'sm' });
        expect(classes).toContain('h-8');
        expect(classes).toContain('min-w-8');
        expect(classes).not.toContain('h-9');
    });

    it('applies size="lg" classes', () => {
        const classes = toggleVariants({ size: 'lg' });
        expect(classes).toContain('h-10');
        expect(classes).toContain('min-w-10');
    });

    it('combines non-default variant and size', () => {
        const classes = toggleVariants({ variant: 'outline', size: 'lg' });
        expect(classes).toContain('border-input');
        expect(classes).toContain('h-10');
    });

    it('appends a custom className', () => {
        const classes = toggleVariants({ className: 'my-custom' });
        expect(classes).toContain('my-custom');
        // still has the defaults - className is additive, not a replacement
        expect(classes).toContain('h-9');
    });
});
