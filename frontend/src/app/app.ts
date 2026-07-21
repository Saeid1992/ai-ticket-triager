import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Classification {
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'bug' | 'feature-request' | 'question' | 'billing';
  sentiment: 'frustrated' | 'neutral' | 'positive';
  summary: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  ticketText = signal('');
  classification = signal<Classification | null>(null);
  draftResponse = signal('');
  isLoading = signal(false);
  errorMessage = signal('');

  async submitTicket() {
    const text = this.ticketText().trim();
    if (!text) {
      this.errorMessage.set('Please enter a ticket description.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.classification.set(null);
    this.draftResponse.set('');

    try {
      const response = await fetch('http://localhost:3000/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketText: text }),
      });

      if (!response.ok) {
        const errBody = await response.json();
        throw new Error(errBody.error || 'Request failed');
      }

      const classificationHeader = response.headers.get('X-Classification');
      if (classificationHeader) {
        this.classification.set(JSON.parse(classificationHeader));
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        this.draftResponse.update((current) => current + chunk);
      }
    } catch (err: any) {
      this.errorMessage.set(err.message || 'Something went wrong.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
