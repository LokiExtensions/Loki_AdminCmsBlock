<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml;

use Magento\Framework\Acl\Builder;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\DbIsolation;

#[AppArea('adminhtml')]
#[AppIsolation(true)]
#[DbIsolation(true)]
class MutationSecurityTest extends AbstractCmsMutationTestCase
{
    public function testRestrictedRoleCannotSave(): void
    {
        $this->assertMutationRejected('save', true);
    }

    public function testRestrictedRoleCannotDelete(): void
    {
        $this->assertMutationRejected('delete', true);
    }

    public function testRestrictedRoleCannotInlineEdit(): void
    {
        $this->assertMutationRejected('inlineEdit', true);
    }

    public function testRestrictedRoleCannotMassDelete(): void
    {
        $this->assertMutationRejected('massDelete', true);
    }

    public function testInvalidFormKeyCannotSave(): void
    {
        $this->assertMutationRejected('save', false);
    }

    public function testInvalidFormKeyCannotDelete(): void
    {
        $this->assertMutationRejected('delete', false);
    }

    public function testInvalidFormKeyCannotInlineEdit(): void
    {
        $this->assertMutationRejected('inlineEdit', false);
    }

    public function testInvalidFormKeyCannotMassDelete(): void
    {
        $this->assertMutationRejected('massDelete', false);
    }

    public function testAllowedRoleCanDelete(): void
    {
        [$block, $untouched, $url, $data] = $this->prepareMutation('delete');
        $this->postTo($url, $data);
        $this->assertDispatchedToCmsBlockAction('delete');
        $this->assertSessionMessages($this->containsEqual('You deleted the block.'));
        self::assertNull($this->reloadBlock((int)$block->getId())->getId());
        self::assertNotNull($this->reloadBlock((int)$untouched->getId())->getId());
    }

    public function testAllowedRoleCanInlineEdit(): void
    {
        [$block, $untouched, $url, $data] = $this->prepareMutation('inlineEdit');
        $this->postTo($url, $data);
        $this->assertDispatchedToCmsBlockAction('inlineEdit');
        self::assertSame(200, $this->getResponse()->getHttpResponseCode());

        $saved = $this->reloadBlock((int)$block->getId());
        self::assertSame('Unauthorized change', $saved->getTitle());
        self::assertSame(0, (int)$saved->getIsActive());
        self::assertSame($block->getContent(), $saved->getContent());
        self::assertSame($untouched->getTitle(), $this->reloadBlock((int)$untouched->getId())->getTitle());
    }

    public function testAllowedRoleCanMassDelete(): void
    {
        [$block, $untouched, $url, $data] = $this->prepareMutation('massDelete');
        $this->postTo($url, $data);
        $this->assertDispatchedToCmsBlockAction('massDelete');
        $this->assertRedirect();
        self::assertNull($this->reloadBlock((int)$block->getId())->getId());
        self::assertNotNull($this->reloadBlock((int)$untouched->getId())->getId());
    }

    private function prepareMutation(string $action): array
    {
        $block = $this->createBlock();
        $untouched = $this->createBlock('<p>Unselected block</p>');
        [$url, $data] = $this->openLokiForm($block);

        if ($action === 'delete') {
            $body = html_entity_decode((string)$this->getResponse()->getBody());
            $pattern = '~https?://[^"\'<> ]+/cms/block/delete/block_id/' . $block->getId() . '/[^"\'<> ]*~';
            self::assertSame(1, preg_match($pattern, $body, $matches));
            $url = $matches[0];
        } elseif ($action !== 'save') {
            $this->resetHttpState();
            $this->dispatch('backend/loki_cms_block/index/index');
            self::assertSame(200, $this->getResponse()->getHttpResponseCode());
            $body = html_entity_decode(str_replace('\\/', '/', (string)$this->getResponse()->getBody()));
            self::assertStringContainsString('LokiAdminGridComponent', $body);
            self::assertSame(1, preg_match('~https?://[^"\'<> ]+/cms/block/' . $action . '/[^"\'<> ]*~', $body, $matches));
            $url = $matches[0];
        }

        $data['block_id'] = $block->getId();
        $data['title'] = 'Unauthorized change';
        $data['content'] = '<p>Unauthorized replacement</p>';
        $data['isAjax'] = 1;
        $data['items'] = [$block->getId() => ['title' => 'Unauthorized change', 'is_active' => 0]];
        $data['selected'] = [$block->getId()];
        $data['namespace'] = 'cms_block_listing';

        return [$block, $untouched, $url, $data];
    }

    private function assertMutationRejected(string $action, bool $denyAcl): void
    {
        [$block, $untouched, $url, $data] = $this->prepareMutation($action);
        $acl = $this->_objectManager->get(Builder::class)->getAcl();
        $roles = $this->_auth->getUser()->getRoles();
        if ($denyAcl) {
            $acl->deny($roles, $this->resource);
        }

        try {
            $this->postTo($url, $data, $denyAcl);
            $this->assertDispatchedToCmsBlockAction($action);
            if ($denyAcl) {
                self::assertSame(403, $this->getResponse()->getHttpResponseCode());
            } else {
                $this->assertRedirect();
            }

            $saved = $this->reloadBlock((int)$block->getId());
            self::assertSame((int)$block->getId(), (int)$saved->getId());
            self::assertSame($block->getTitle(), $saved->getTitle());
            self::assertSame($block->getContent(), $saved->getContent());
            self::assertSame(1, (int)$saved->getIsActive());
            self::assertSame($untouched->getContent(), $this->reloadBlock((int)$untouched->getId())->getContent());
        } finally {
            if ($denyAcl) {
                $acl->allow($roles, $this->resource);
            }
        }
    }
}
